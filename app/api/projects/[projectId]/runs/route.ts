import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { callModel } from "@/lib/openrouter";

type RunRequestBody = {
  templateId?: string;
  category: string;
  userPrompt: string;
  generatedPrompt: string;
  primaryModelId: string;
  secondaryModelIds?: string[];
};

type Params =
  | { projectId: string }
  | Promise<{
      projectId: string;
    }>;

export async function POST(req: Request, { params }: { params: Params }) {
  try {
    const body = (await req.json()) as RunRequestBody;
    console.log("[runs] start", {
      category: body.category,
      primaryModelId: body.primaryModelId,
      secondaryModelIds: body.secondaryModelIds,
    });
    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json({ error: "OPENROUTER_API_KEY is not set on the server." }, { status: 400 });
    }

    const { projectId } = await params;
    if (!projectId) {
      return NextResponse.json({ error: "projectId is required" }, { status: 400 });
    }
    const primaryModel = await prisma.modelConfig.findUnique({ where: { id: body.primaryModelId } });
    if (!primaryModel) {
      return NextResponse.json({ error: "Primary model not found." }, { status: 404 });
    }

    const secondaryModels = body.secondaryModelIds?.length
      ? await prisma.modelConfig.findMany({ where: { id: { in: body.secondaryModelIds } } })
      : [];

    const promptRun = await prisma.promptRun.create({
      data: {
        projectId,
        templateId: body.templateId ?? null,
        category: body.category,
        userPrompt: body.userPrompt,
        generatedPrompt: body.generatedPrompt,
        primaryModelId: primaryModel.id,
      },
    });

    const messages = [{ role: "user" as const, content: body.generatedPrompt }];
    const statuses: {
      modelId: string;
      label: string;
      role: string;
      status: "success" | "error";
      durationMs: number;
      message?: string;
    }[] = [];

    let primaryContent = "";
    const primaryStart = Date.now();
    try {
      console.log("[runs] calling primary", { modelId: primaryModel.modelId });
      primaryContent = await callModel(primaryModel.modelId, messages);
      statuses.push({
        modelId: primaryModel.id,
        label: primaryModel.label,
        role: "PRIMARY",
        status: "success",
        durationMs: Date.now() - primaryStart,
      });
    } catch (error) {
      statuses.push({
        modelId: primaryModel.id,
        label: primaryModel.label,
        role: "PRIMARY",
        status: "error",
        durationMs: Date.now() - primaryStart,
        message: error instanceof Error ? error.message : "Primary model call failed",
      });
      console.error("[runs] primary model failed", error);
      return NextResponse.json({ error: "Primary model call failed.", statuses }, { status: 500 });
    }

    const secondaryResults = await Promise.all(
      secondaryModels.map(async (model) => {
        const start = Date.now();
        try {
          console.log("[runs] calling secondary", { modelId: model.modelId });
          const content = await callModel(model.modelId, messages);
          statuses.push({
            modelId: model.id,
            label: model.label,
            role: "SECONDARY",
            status: "success",
            durationMs: Date.now() - start,
          });
          return { model, content };
        } catch (error) {
          const message = error instanceof Error ? error.message : "Secondary model call failed";
          statuses.push({
            modelId: model.id,
            label: model.label,
            role: "SECONDARY",
            status: "error",
            durationMs: Date.now() - start,
            message,
          });
          console.error(`[runs] secondary model failed`, { modelId: model.id, message });
          return { model, content: `Error: ${message}` };
        }
      }),
    );

    await prisma.modelResponse.create({
      data: {
        promptRunId: promptRun.id,
        modelConfigId: primaryModel.id,
        role: "PRIMARY",
        content: primaryContent,
      },
    });

    if (secondaryResults.length) {
      await prisma.modelResponse.createMany({
        data: secondaryResults.map((item) => ({
          promptRunId: promptRun.id,
          modelConfigId: item.model.id,
          role: "SECONDARY",
          content: item.content,
        })),
      });
    }

    let createdExtras: {
      id: string;
      key: string;
      category: string;
      title: string;
      description: string;
      sourceModelId: string;
      addedManually: boolean;
      selectedByUser: boolean;
    }[] = [];

    if (secondaryResults.length) {
      try {
        const comparisonPrompt = buildComparisonPrompt(primaryContent, secondaryResults);
        console.log("[runs] calling comparison", { modelId: primaryModel.modelId });
        const comparisonRaw = await callModel(primaryModel.modelId, [
          { role: "user", content: comparisonPrompt },
        ]);
        const extras = parseExtras(comparisonRaw);

        const extrasCreated = await Promise.all(
          extras.map((extra, index) =>
            prisma.extraSuggestion.create({
              data: {
                promptRunId: promptRun.id,
                sourceModelId:
                  secondaryResults.find((_, idx) => (extra.source_model ?? "") === `secondary_${idx + 1}`)
                    ?.model.id ?? secondaryResults[0].model.id,
                key: extra.id || `extra_${index + 1}`,
                category: extra.category ?? "OTHER",
                title: extra.title,
                description: extra.description,
                addedManually: false,
              },
            }),
          ),
        );

        createdExtras = extrasCreated;
      } catch (error) {
        console.error("[runs] comparison/extras failed", error);
        statuses.push({
          modelId: primaryModel.id,
          label: primaryModel.label,
          role: "PRIMARY",
          status: "error",
          durationMs: 0,
          message: "Comparison step failed",
        });
      }
    }

    return NextResponse.json({
      runId: promptRun.id,
      generatedPrompt: promptRun.generatedPrompt,
      responses: {
        primary: { model: primaryModel, content: primaryContent },
        secondary: secondaryResults.map((item) => ({ model: item.model, content: item.content })),
      },
      extras: createdExtras,
      statuses,
    });
  } catch (error) {
    console.error("[runs] unhandled error", error);
    return NextResponse.json({ error: "Failed to run models." }, { status: 500 });
  }
}

function buildComparisonPrompt(
  primaryContent: string,
  secondaryResults: { model: { label: string; id: string }; content: string }[],
) {
  const secondaryBlock = secondaryResults
    .map(
      (result, index) =>
        `Secondary answer ${index + 1} (${result.model.label}): <<<SEC_${index + 1}>>>\n${result.content}\n<<<END_SEC_${index + 1}>>>`,
    )
    .join("\n\n");

  return `You are comparing multiple model answers.
Primary answer: <<<PRIMARY>>>
${primaryContent}
<<<END_PRIMARY>>>

${secondaryBlock}

Identify ideas, details, test cases, constraints, risks or explanations that appear in any secondary answer but not clearly in the primary. For each, output a JSON object with:
- id (short snake_case key like "extra_1")
- source_model (use "secondary_<index>" using the numbering above)
- category (one of TEST_CASE, EXAMPLE, CONSTRAINT, EXPLANATION, RISK, OTHER)
- title (short human label)
- description (1–3 sentences)

Return ONLY valid JSON: { "extras": [ ... ] }`;
}

function parseExtras(raw: string) {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.extras)) {
      return parsed.extras as {
        id?: string;
        source_model?: string;
        category?: string;
        title: string;
        description: string;
      }[];
    }
  } catch (err) {
    console.error("Failed to parse extras JSON", err);
  }
  return [];
}
