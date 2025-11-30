import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type Params =
  | { templateId: string }
  | Promise<{
      templateId: string;
    }>;

export async function GET(_req: Request, { params }: { params: Params }) {
  const { templateId } = await params;
  if (!templateId) {
    return NextResponse.json({ error: "templateId is required" }, { status: 400 });
  }
  const template = await prisma.promptTemplate.findUnique({ where: { id: templateId } });
  if (!template) {
    return NextResponse.json({ error: "Template not found." }, { status: 404 });
  }
  return NextResponse.json({ template });
}

export async function PUT(req: Request, { params }: { params: Params }) {
  try {
    const { templateId } = await params;
    if (!templateId) {
      return NextResponse.json({ error: "templateId is required" }, { status: 400 });
    }
    const body = await req.json();
    const template = await prisma.promptTemplate.update({
      where: { id: templateId },
      data: {
        name: body.name,
        category: body.category,
        body: body.body,
        projectId: body.projectId ?? null,
        isDefaultForCategory: body.isDefaultForCategory ?? false,
      },
    });
    return NextResponse.json({ template });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to update template." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Params }) {
  try {
    const { templateId } = await params;
    if (!templateId) {
      return NextResponse.json({ error: "templateId is required" }, { status: 400 });
    }
    await prisma.promptTemplate.delete({ where: { id: templateId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to delete template." }, { status: 500 });
  }
}
