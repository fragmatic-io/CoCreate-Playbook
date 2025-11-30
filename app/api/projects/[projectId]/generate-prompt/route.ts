import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureDefaultSections } from "@/lib/sections";
import { renderPromptFromTemplate } from "@/lib/prompt";

type Params =
  | { projectId: string }
  | Promise<{
      projectId: string;
    }>;

export async function POST(req: Request, { params }: { params: Params }) {
  try {
    const body = await req.json();
    const { projectId } = await params;
    if (!projectId) {
      return NextResponse.json({ error: "projectId is required" }, { status: 400 });
    }

    await ensureDefaultSections(projectId);

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        sections: {
          include: { notes: true },
          orderBy: { orderIndex: "asc" },
        },
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    let template = null;
    if (body.templateId) {
      template = await prisma.promptTemplate.findUnique({ where: { id: body.templateId } });
    }
    if (!template && body.category) {
      template = await prisma.promptTemplate.findFirst({
        where: { category: body.category, isDefaultForCategory: true },
      });
    }
    if (!template) {
      return NextResponse.json({ error: "Template not found for this category." }, { status: 404 });
    }

    const generatedPrompt = renderPromptFromTemplate(template, {
      sections: project.sections,
      userPrompt: body.userPrompt ?? "",
    });

    return NextResponse.json({
      generatedPrompt,
      category: template.category,
      templateId: template.id,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to generate prompt." }, { status: 500 });
  }
}
