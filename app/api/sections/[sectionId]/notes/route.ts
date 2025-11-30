import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type Params =
  | { sectionId: string }
  | Promise<{
      sectionId: string;
    }>;

export async function GET(_req: Request, { params }: { params: Params }) {
  const { sectionId } = await params;
  if (!sectionId) {
    return NextResponse.json({ error: "sectionId is required" }, { status: 400 });
  }
  const notes = await prisma.canvasNote.findMany({
    where: { sectionId },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ notes });
}

export async function POST(req: Request, { params }: { params: Params }) {
  try {
    const { sectionId } = await params;
    if (!sectionId) {
      return NextResponse.json({ error: "sectionId is required" }, { status: 400 });
    }
    const body = await req.json();
    const note = await prisma.canvasNote.create({
      data: {
        sectionId,
        text: body.text,
        status: body.status,
        tag: body.tag,
      },
    });
    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to create note." }, { status: 500 });
  }
}
