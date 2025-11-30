import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const models = await prisma.modelConfig.findMany({ orderBy: { createdAt: "asc" } });
  return NextResponse.json({ models });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.label || !body.modelId || !body.role) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    if (body.role === "PRIMARY") {
      await prisma.modelConfig.updateMany({
        where: { role: "PRIMARY", id: { not: "" } },
        data: { role: "SECONDARY" },
      });
    }

    const model = await prisma.modelConfig.create({
      data: {
        label: body.label,
        modelId: body.modelId,
        role: body.role,
        isActive: body.isActive ?? true,
      },
    });

    return NextResponse.json({ model }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to create model config." }, { status: 500 });
  }
}
