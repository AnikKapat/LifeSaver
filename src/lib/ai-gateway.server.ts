import { GoogleGenAI } from "@google/genai";

import { Buffer } from "node:buffer";
// Lovable AI Gateway provider (server-only).
const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1";

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY || process.env.CLAUDE_API_KEY;
  if (!key) throw new Error("Missing AI API key. Set GEMINI_API_KEY.");
  return key;
}

function isGoogleKey(key: string) {
  return /^AQ\.|^ya29\.|^AIza/.test(key);
}

function getHeaders(key: string) {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${key}`,
  };
}

async function callGoogleGemini(opts: {
  model?: string;
  system?: string;
  user: string;
  temperature?: number;
  response_format?: { type: "json_object" };
}): Promise<string> {
  const ai = new GoogleGenAI({
    apiKey: getApiKey(),
  });

  const prompt = [
    opts.system ? `SYSTEM:\n${opts.system}` : "",
    opts.user,
  ]
    .filter(Boolean)
    .join("\n\n");

  const response = await ai.models.generateContent({
    model: opts.model || process.env.GOOGLE_GEMINI_MODEL || "gemini-2.5-flash",
    contents: prompt,
    config: {
      temperature: opts.temperature ?? 0.4,
      responseMimeType:
        opts.response_format?.type === "json_object"
          ? "application/json"
          : "text/plain",
    },
  });

  return response.text ?? "";
}

export async function callAIChat(opts: {
  model?: string;
  system?: string;
  user: string;
  temperature?: number;
  response_format?: { type: "json_object" };
}): Promise<string> {
  const key = getApiKey();

  // Google AI Studio API key
  if (isGoogleKey(key)) {
    return callGoogleGemini(opts);
  }

  // Lovable AI Gateway (Claude/OpenRouter/etc.)
  const body = {
    model:
      opts.model ??
      (process.env.GEMINI_MODEL || "google/gemini-3-flash-preview"),
    messages: [
      ...(opts.system
        ? [{ role: "system", content: opts.system }]
        : []),
      { role: "user", content: opts.user },
    ],
    temperature: opts.temperature ?? 0.4,
    ...(opts.response_format
      ? { response_format: opts.response_format }
      : {}),
  };

  const r = await fetch(`${GATEWAY_URL}/chat/completions`, {
    method: "POST",
    headers: getHeaders(key),
    body: JSON.stringify(body),
  });

  if (!r.ok) {
    const t = await r.text();

    if (r.status === 429)
      throw new Error("AI is rate limited. Try again in a moment.");

    if (r.status === 402)
      throw new Error("AI credits exhausted. Add credits in workspace billing.");

    throw new Error(`AI gateway ${r.status}: ${t.slice(0, 200)}`);
  }

  const j = (await r.json()) as {
    choices: { message: { content: string } }[];
  };

  return j.choices?.[0]?.message?.content ?? "";
}

export async function transcribeAudio(file: Blob): Promise<string> {
  const ai = new GoogleGenAI({
    apiKey: getApiKey(),
  });

  const arrayBuffer = await file.arrayBuffer();

  const response = await ai.models.generateContent({
    model: process.env.GOOGLE_GEMINI_MODEL || "gemini-2.5-flash",
    contents: [
      {
        inlineData: {
          mimeType: file.type || "audio/webm",
          data: Buffer.from(arrayBuffer).toString("base64"),
        },
      },
      {
        text: "Transcribe this audio accurately. Return ONLY the transcription with no additional explanation.",
      },
    ],
  });

  const transcript =
    response.text ||
    response.candidates?.[0]?.content?.parts
      ?.map((part: any) => part.text || "")
      .join("") ||
    "";

  if (!transcript.trim()) {
    throw new Error("Gemini returned an empty transcription.");
  }

  return transcript.trim();
}