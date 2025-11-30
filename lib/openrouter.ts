import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

const apiKey = process.env.OPENROUTER_API_KEY;

export const openrouter = new OpenAI({
  apiKey,
  baseURL: "https://openrouter.ai/api/v1",
});

export async function callModel(
  modelId: string,
  messages: ChatCompletionMessageParam[],
  options?: { temperature?: number; maxTokens?: number },
) {
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set.");
  }

  const completion = await openrouter.chat.completions.create({
    model: modelId,
    messages,
    temperature: options?.temperature,
    max_tokens: options?.maxTokens,
  });

  return completion.choices[0]?.message?.content ?? "";
}
