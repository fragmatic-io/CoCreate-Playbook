import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type Params =
  | { modelId: string }
  | Promise<{
      modelId: string;
    }>;

export async function PUT(req: Request, { params }: { params: Params }) {
  try {
    const { modelId } = await params;
    if (!modelId) {
      return NextResponse.json({ error: "modelId is required" }, { status: 400 });
    }
    const body = await req.json();

    if (body.role === "PRIMARY") {
      await prisma.modelConfig.updateMany({
        where: { role: "PRIMARY", id: { not: modelId } },
        data: { role: "SECONDARY" },
      });
    }

    const model = await prisma.modelConfig.update({
      where: { id: modelId },
      data: {
        label: body.label,
        modelId: body.modelId,
        role: body.role,
        isActive: body.isActive,
      },
    });
    return NextResponse.json({ model });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to update model config." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Params }) {
  try {
    const { modelId } = await params;
    if (!modelId) {
      return NextResponse.json({ error: "modelId is required" }, { status: 400 });
    }
    await prisma.modelConfig.delete({ where: { id: modelId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to delete model config." }, { status: 500 });
  }
}
