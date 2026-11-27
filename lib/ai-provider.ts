import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { AIConfig, AIConfigSchema, zodToCleanJsonSchema } from "./schemas";

export type AIErrorCode =
  | "OLLAMA_OFFLINE"
  | "MODEL_NOT_FOUND"
  | "AUTH_ERROR"
  | "RATE_LIMIT"
  | "INVALID_RESPONSE"
  | "NETWORK_ERROR";

export class AIProviderError extends Error {
  code: AIErrorCode;
  provider: string;
  hint?: string;

  constructor(
    message: string,
    code: AIErrorCode,
    provider: string,
    hint?: string
  ) {
    super(message);
    this.name = "AIProviderError";
    this.code = code;
    this.provider = provider;
    this.hint = hint;
  }
}

export interface StructuredGenerationParams<T extends z.ZodType> {
  config: AIConfig;
  schema: T;
  schemaName: string;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
}

function normalizeBaseUrl(url: string, fallback: string): string {
  const trimmed = (url || fallback).trim().replace(/\/+$/, "");
  return trimmed || fallback;
}

/**
 * Extracts raw JSON from a model response, handling optional markdown fences.
 */
function parseJsonSafely(rawText: string): unknown {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced?.[1]) {
      return JSON.parse(fenced[1].trim());
    }
    const firstBrace = trimmed.indexOf("{");
    const lastBrace = trimmed.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Response did not contain valid JSON.");
  }
}

async function callOllama<T extends z.ZodType>(
  params: StructuredGenerationParams<T>,
  jsonSchema: Record<string, unknown>
): Promise<string> {
  const baseUrl = normalizeBaseUrl(
    params.config.baseUrl,
    "http://localhost:11434"
  );
  const model = params.config.model || "qwen3:8b";

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: jsonSchema,
        options: {
          temperature: params.temperature ?? 0.2,
          num_ctx: 16384,
        },
        messages: [
          { role: "system", content: params.systemPrompt },
          { role: "user", content: params.userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(180_000),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new AIProviderError(
      `Could not reach local Ollama server at ${baseUrl}. Make sure Ollama is running.`,
      "OLLAMA_OFFLINE",
      "ollama",
      `Run "ollama serve" and "ollama pull ${model}", or switch to Demo Mode / Cloud API in AI Settings. (${msg})`
    );
  }

  if (!res.ok) {
    const bodyText = await res.text().catch(() => "");
    if (res.status === 404 || /not found/i.test(bodyText)) {
      throw new AIProviderError(
        `Model "${model}" was not found in your local Ollama instance.`,
        "MODEL_NOT_FOUND",
        "ollama",
        `Run "ollama pull ${model}" in your terminal or select an installed model in AI Settings.`
      );
    }
    throw new AIProviderError(
      `Ollama returned HTTP ${res.status}: ${bodyText || res.statusText}`,
      "NETWORK_ERROR",
      "ollama"
    );
  }

  const data = (await res.json()) as {
    message?: { content?: string };
    response?: string;
    error?: string;
  };

  if (data.error) {
    throw new AIProviderError(data.error, "NETWORK_ERROR", "ollama");
  }

  const content = data.message?.content ?? data.response;
  if (!content) {
    throw new AIProviderError(
      "Ollama returned an empty response.",
      "INVALID_RESPONSE",
      "ollama"
    );
  }

  return content;
}

async function callGemini<T extends z.ZodType>(
  params: StructuredGenerationParams<T>,
  jsonSchema: Record<string, unknown>
): Promise<string> {
  const apiKey = params.config.apiKey?.trim();
  if (!apiKey) {
    throw new AIProviderError(
      "Google Gemini API key is missing.",
      "AUTH_ERROR",
      "gemini",
      "Open AI Settings and paste your Google Gemini API key."
    );
  }

  const model = params.config.model || "gemini-2.5-flash";
  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model,
      contents: params.userPrompt,
      config: {
        systemInstruction: params.systemPrompt,
        temperature: params.temperature ?? 0.2,
        responseMimeType: "application/json",
        responseJsonSchema: jsonSchema,
      },
    });

    if (!response.text) {
      throw new AIProviderError(
        "Gemini returned an empty response.",
        "INVALID_RESPONSE",
        "gemini"
      );
    }
    return response.text;
  } catch (err) {
    if (err instanceof AIProviderError) throw err;
    const msg = err instanceof Error ? err.message : String(err);
    if (/401|403|api key|permission|unauthenticated/i.test(msg)) {
      throw new AIProviderError(
        "Invalid or unauthorized Google Gemini API key.",
        "AUTH_ERROR",
        "gemini",
        "Verify your Gemini API key in AI Settings."
      );
    }
    if (/429|quota|rate/i.test(msg)) {
      throw new AIProviderError(
        "Gemini rate limit or quota exceeded.",
        "RATE_LIMIT",
        "gemini",
        msg
      );
    }
    throw new AIProviderError(
      `Gemini request failed: ${msg}`,
      "NETWORK_ERROR",
      "gemini"
    );
  }
}

async function callOpenAICompatible<T extends z.ZodType>(
  params: StructuredGenerationParams<T>,
  jsonSchema: Record<string, unknown>
): Promise<string> {
  const baseUrl = normalizeBaseUrl(
    params.config.baseUrl,
    "https://api.openai.com/v1"
  );
  const apiKey = params.config.apiKey?.trim();
  const isLocalEndpoint =
    baseUrl.includes("localhost") || baseUrl.includes("127.0.0.1");

  if (!apiKey && !isLocalEndpoint) {
    throw new AIProviderError(
      "API key is required for this OpenAI-compatible provider.",
      "AUTH_ERROR",
      "openai-compatible",
      "Open AI Settings and enter your API key (Groq, OpenRouter, or OpenAI)."
    );
  }

  const model = params.config.model || "gpt-4o-mini";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const endpoint = baseUrl.endsWith("/chat/completions")
    ? baseUrl
    : `${baseUrl}/chat/completions`;

  const schemaGuide = `\n\nReturn ONLY a single valid JSON object strictly matching this JSON Schema:\n${JSON.stringify(
    jsonSchema
  )}`;

  const makeRequest = async (useJsonSchemaFormat: boolean) => {
    return fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model,
        temperature: params.temperature ?? 0.2,
        response_format: useJsonSchemaFormat
          ? {
              type: "json_schema",
              json_schema: {
                name: params.schemaName,
                strict: true,
                schema: jsonSchema,
              },
            }
          : { type: "json_object" },
        messages: [
          {
            role: "system",
            content: params.systemPrompt + (useJsonSchemaFormat ? "" : schemaGuide),
          },
          { role: "user", content: params.userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(isLocalEndpoint ? 300_000 : 120_000),
    });
  };

  let res: Response;
  try {
    // Local servers like LM Studio enforce strict GBNF grammar via json_schema (faster & avoids thinking bloat);
    // remote endpoints fall back smoothly if json_schema is unsupported.
    res = await makeRequest(isLocalEndpoint);
    if (res.status === 400) {
      res = await makeRequest(!isLocalEndpoint);
    }
    if (res.status === 400) {
      res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model,
          temperature: params.temperature ?? 0.2,
          messages: [
            { role: "system", content: params.systemPrompt + schemaGuide },
            { role: "user", content: params.userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(isLocalEndpoint ? 300_000 : 120_000),
      });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new AIProviderError(
      `Failed to connect to ${baseUrl}: ${msg}`,
      "NETWORK_ERROR",
      "openai-compatible"
    );
  }

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    if (res.status === 401 || res.status === 403) {
      throw new AIProviderError(
        "Authentication failed with the OpenAI-compatible provider.",
        "AUTH_ERROR",
        "openai-compatible",
        "Check your API key and Base URL in AI Settings."
      );
    }
    if (res.status === 429) {
      throw new AIProviderError(
        "Rate limit reached on the OpenAI-compatible API.",
        "RATE_LIMIT",
        "openai-compatible",
        errBody
      );
    }
    throw new AIProviderError(
      `Provider returned HTTP ${res.status}: ${errBody || res.statusText}`,
      "NETWORK_ERROR",
      "openai-compatible"
    );
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new AIProviderError(
      "Provider returned an empty message.",
      "INVALID_RESPONSE",
      "openai-compatible"
    );
  }
  return content;
}

/**
 * Unified AI Provider Adapter: executes structured JSON generation against
 * Local Ollama (default, free), Google Gemini API, or any OpenAI-Compatible API,
 * then strictly validates the parsed output with Zod.
 */
export async function generateStructuredOutput<T extends z.ZodType>(
  params: StructuredGenerationParams<T>
): Promise<z.infer<T>> {
  const safeConfig = AIConfigSchema.parse(params.config);
  const jsonSchema = zodToCleanJsonSchema(params.schema);

  let rawText: string;
  switch (safeConfig.provider) {
    case "ollama":
      rawText = await callOllama({ ...params, config: safeConfig }, jsonSchema);
      break;
    case "gemini":
      rawText = await callGemini({ ...params, config: safeConfig }, jsonSchema);
      break;
    case "openai-compatible":
      rawText = await callOpenAICompatible(
        { ...params, config: safeConfig },
        jsonSchema
      );
      break;
  }

  let parsedJson: unknown;
  try {
    parsedJson = parseJsonSafely(rawText);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new AIProviderError(
      `Model output could not be parsed as JSON: ${msg}`,
      "INVALID_RESPONSE",
      safeConfig.provider,
      "Try a stronger model or switch to Demo Mode / Gemini 2.5 Flash."
    );
  }

  const validated = params.schema.safeParse(parsedJson);
  if (!validated.success) {
    const issueSummary = validated.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new AIProviderError(
      `Structured output failed schema validation (${issueSummary}).`,
      "INVALID_RESPONSE",
      safeConfig.provider,
      "Try re-running or selecting a model with stronger JSON schema adherence (e.g., qwen3:8b or gemini-2.5-flash)."
    );
  }

  return validated.data;
}
