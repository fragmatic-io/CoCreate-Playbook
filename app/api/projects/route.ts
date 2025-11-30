import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureDefaultSections } from "@/lib/sections";

export async function GET() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      primaryModel: true,
      sections: { include: { notes: true } },
    },
  });

  return NextResponse.json({ projects });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.name || !body.description) {
      return NextResponse.json({ error: "Name and description are required." }, { status: 400 });
    }

    const primaryModel = await prisma.modelConfig.findFirst({
      where: { role: "PRIMARY", isActive: true },
    });

    const project = await prisma.project.create({
      data: {
        name: body.name,
        description: body.description,
        primaryModelId: primaryModel?.id,
      },
    });

    await ensureDefaultSections(project.id);

    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to create project." }, { status: 500 });
  }
}
