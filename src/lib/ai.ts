import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

// Pick the LLM with env vars only; nothing else in the app knows which provider is used.
//   AI_PROVIDER=google     free tier, needs GOOGLE_GENERATIVE_AI_API_KEY (default)
//   AI_PROVIDER=ollama     free + local, runs in the "ollama" Docker profile
//   AI_PROVIDER=anthropic  paid, needs ANTHROPIC_API_KEY
const DEFAULT_MODEL = {
  google: "gemini-3.5-flash", // check ai.google.dev/gemini-api/docs/models for current free-tier models
  ollama: "qwen2.5:7b",       // good at tool calling for its size; use qwen2.5:3b on low-RAM machines
  anthropic: "claude-haiku-5-5",
} as const;
type Provider = keyof typeof DEFAULT_MODEL;

export const PROVIDER = (process.env.AI_PROVIDER ?? "google") as Provider;
export const MODEL_ID = process.env.AI_MODEL ?? DEFAULT_MODEL[PROVIDER];
export const PROMPT_VERSION = "job-assistant@1";

export function aiConfigError(): string | null {
  const fix = " Add it to .env, then run: docker compose up -d --force-recreate app";
  if (!(PROVIDER in DEFAULT_MODEL)) return `Unknown AI_PROVIDER "${PROVIDER}". Use google, ollama or anthropic.`;
  if (PROVIDER === "google" && !process.env.GOOGLE_GENERATIVE_AI_API_KEY)
    return "GOOGLE_GENERATIVE_AI_API_KEY is not set. Get a free key at https://aistudio.google.com/apikey." + fix;
  if (PROVIDER === "anthropic" && !process.env.ANTHROPIC_API_KEY) return "ANTHROPIC_API_KEY is not set." + fix;
  return null;
}

export function model(): LanguageModel {
  switch (PROVIDER) {
    case "ollama":
      return createOpenAICompatible({
        name: "ollama",
        baseURL: process.env.OLLAMA_BASE_URL ?? "http://ollama:11434/v1",
      }).chatModel(MODEL_ID);
    case "anthropic":
      return anthropic(MODEL_ID);
    default:
      return google(MODEL_ID);
  }
}
