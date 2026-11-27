import { NextRequest, NextResponse } from "next/server";

interface OllamaTagModel {
  name: string;
  model?: string;
  size?: number;
  modified_at?: string;
  details?: {
    parameter_size?: string;
    quantization_level?: string;
    family?: string;
  };
}

export async function GET(req: NextRequest) {
  const rawBaseUrl =
    req.nextUrl.searchParams.get("baseUrl") || "http://localhost:11434";
  const baseUrl = rawBaseUrl.trim().replace(/\/+$/, "") || "http://localhost:11434";

  try {
    const res = await fetch(`${baseUrl}/api/tags`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) {
      return NextResponse.json(
        {
          connected: false,
          baseUrl,
          models: [],
          error: `Ollama responded with HTTP ${res.status}`,
        },
        { status: 200 }
      );
    }

    const data = (await res.json()) as { models?: OllamaTagModel[] };
    const models = (data.models ?? []).map((m) => ({
      name: m.name,
      size: m.size ?? 0,
      parameterSize: m.details?.parameter_size ?? "",
      family: m.details?.family ?? "",
    }));

    return NextResponse.json({
      connected: true,
      baseUrl,
      models,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Connection refused";
    return NextResponse.json(
      {
        connected: false,
        baseUrl,
        models: [],
        error: message,
      },
      { status: 200 }
    );
  }
}
