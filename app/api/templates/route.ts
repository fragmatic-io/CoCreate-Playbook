import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId");

  const templates = await prisma.promptTemplate.findMany({
    where: projectId
      ? { OR: [{ projectId: null }, { projectId }] }
      : {},
    include: { project: true },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ templates });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const template = await prisma.promptTemplate.create({
      data: {
        name: body.name,
        category: body.category,
        body: body.body,
        projectId: body.projectId,
        isDefaultForCategory: body.isDefaultForCategory ?? false,
      },
    });
    return NextResponse.json({ template }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to create template." }, { status: 500 });
  }
}
