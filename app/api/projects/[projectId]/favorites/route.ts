import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: { projectId: string } }) {
  const favorites = await prisma.favoriteAnswer.findMany({
    where: { projectId: params.projectId },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ favorites });
}

export async function POST(req: Request, { params }: { params: { projectId: string } }) {
  try {
    const body = await req.json();
    if (!body.title || !body.content) {
      return NextResponse.json({ error: "Title and content are required" }, { status: 400 });
    }
    const favorite = await prisma.favoriteAnswer.create({
      data: {
        project: { connect: { id: params.projectId } },
        promptRun: body.promptRunId ? { connect: { id: body.promptRunId } } : undefined,
        title: body.title,
        content: body.content,
      },
    });
    return NextResponse.json({ favorite }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to save favorite" }, { status: 500 });
  }
}
