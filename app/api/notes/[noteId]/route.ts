import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type Params =
  | { noteId: string }
  | Promise<{
      noteId: string;
    }>;

export async function PUT(req: Request, { params }: { params: Params }) {
  try {
    const { noteId } = await params;
    if (!noteId) {
      return NextResponse.json({ error: "noteId is required" }, { status: 400 });
    }
    const body = await req.json();
    const note = await prisma.canvasNote.update({
      where: { id: noteId },
      data: {
        text: body.text,
        status: body.status,
        tag: body.tag,
      },
    });
    return NextResponse.json({ note });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to update note." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Params }) {
  try {
    const { noteId } = await params;
    if (!noteId) {
      return NextResponse.json({ error: "noteId is required" }, { status: 400 });
    }
    await prisma.canvasNote.delete({ where: { id: noteId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to delete note." }, { status: 500 });
  }
}
