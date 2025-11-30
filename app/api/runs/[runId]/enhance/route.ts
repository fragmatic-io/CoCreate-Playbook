import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { callModel } from "@/lib/openrouter";

type EnhanceBody = {
  selectedExtraIds?: string[];
  manualItems?: { category: string; title: string; description: string }[];
};

type Params =
  | { runId: string }
  | Promise<{
      runId: string;
    }>;

export async function POST(req: Request, { params }: { params: Params }) {
  try {
    const body = (await req.json()) as EnhanceBody;
    const { runId } = await params;
    if (!runId) {
      return NextResponse.json({ error: "runId is required" }, { status: 400 });
    }
    const run = await prisma.promptRun.findUnique({
      where: { id: runId },
      include: {
        extras: true,
        responses: true,
        primaryModel: true,
      },
    });

    if (!run) {
      return NextResponse.json({ error: "Prompt run not found." }, { status: 404 });
    }

    const primaryResponse = run.responses.find((r) => r.role === "PRIMARY");
    if (!primaryResponse) {
      return NextResponse.json({ error: "Primary response missing." }, { status: 400 });
    }

    const chosen = run.extras.filter((extra) => body.selectedExtraIds?.includes(extra.id));
    const manualItems = body.manualItems ?? [];

    if (body.selectedExtraIds?.length) {
      await prisma.extraSuggestion.updateMany({
        where: { id: { in: body.selectedExtraIds } },
        data: { selectedByUser: true },
      });
    }

    if (manualItems.length) {
      await prisma.extraSuggestion.createMany({
        data: manualItems.map((item, index) => ({
          promptRunId: run.id,
          sourceModelId: run.primaryModelId,
          key: `manual_${Date.now()}_${index}`,
          category: item.category ?? "OTHER",
          title: item.title,
          description: item.description,
          addedManually: true,
          selectedByUser: true,
        })),
      });
    }

    const payload = [...chosen.map((item) => ({
      id: item.key,
      category: item.category,
      title: item.title,
      description: item.description,
    })), ...manualItems];

    const enhancementPrompt = `You previously wrote this answer:
<<<ORIGINAL_ANSWER>>>
${primaryResponse.content}
<<<END_ORIGINAL>>>

The user has selected these additional ideas to incorporate:
${JSON.stringify(payload)}

Please rewrite your answer, integrating these items naturally.
Maintain a clear structure (headings, bullet lists, code blocks where appropriate).
Do NOT mention other models or this selection process.
Return only the improved answer as plain text.`;

    const enhanceStart = Date.now();
    const enhancedContent = await callModel(run.primaryModel.modelId, [
      { role: "user", content: enhancementPrompt },
    ]);
    const enhanceDurationMs = Date.now() - enhanceStart;

    await prisma.promptRun.update({
      where: { id: run.id },
      data: { enhancedContent },
    });

    return NextResponse.json({ enhancedContent, durationMs: enhanceDurationMs });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to enhance response." }, { status: 500 });
  }
}
