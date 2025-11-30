import { NextResponse } from "next/server";
import { callModel } from "@/lib/openrouter";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.modelId || !body.prompt) {
      return NextResponse.json({ error: "modelId and prompt are required" }, { status: 400 });
    }
    const start = Date.now();
    const content = await callModel(body.modelId, [{ role: "user", content: body.prompt }]);
    return NextResponse.json({ content, durationMs: Date.now() - start });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to test model" },
      { status: 500 },
    );
  }
}
