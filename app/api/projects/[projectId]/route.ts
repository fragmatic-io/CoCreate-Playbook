import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureDefaultSections } from "@/lib/sections";

type Params =
  | { projectId: string }
  | Promise<{
      projectId: string;
    }>;

export async function GET(_req: Request, { params }: { params: Params }) {
  const { projectId } = await params;
  if (!projectId) {
    return NextResponse.json({ error: "projectId is required" }, { status: 400 });
  }
  await ensureDefaultSections(projectId);

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      primaryModel: true,
      sections: {
        include: { notes: { orderBy: { createdAt: "desc" } } },
        orderBy: { orderIndex: "asc" },
      },
      templates: true,
    },
  });

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  return NextResponse.json({ project });
}

export async function PUT(req: Request, { params }: { params: Params }) {
  try {
    const body = await req.json();
    const { projectId } = await params;
    if (!projectId) {
      return NextResponse.json({ error: "projectId is required" }, { status: 400 });
    }
    const project = await prisma.project.update({
      where: { id: projectId },
      data: {
        name: body.name,
        description: body.description,
        primaryModelId: body.primaryModelId,
      },
    });
    return NextResponse.json({ project });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to update project." }, { status: 500 });
  }
}
