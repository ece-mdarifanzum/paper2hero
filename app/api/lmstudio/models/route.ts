import { NextRequest, NextResponse } from "next/server";

interface OpenAIModelItem {
  id: string;
  object?: string;
}

export async function GET(req: NextRequest) {
  const rawBaseUrl =
    req.nextUrl.searchParams.get("baseUrl") || "http://localhost:1234/v1";
  const clean = rawBaseUrl.trim().replace(/\/+$/, "") || "http://localhost:1234/v1";
  const modelsUrl = clean.endsWith("/models") ? clean : `${clean}/models`;

  try {
    const res = await fetch(modelsUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });

    if (!res.ok) {
      return NextResponse.json({
        connected: false,
        baseUrl: clean,
        models: [],
      });
    }

    const data = (await res.json()) as { data?: OpenAIModelItem[] };
    const models = (data.data ?? [])
      .map((m) => m.id)
      .filter((id) => id && !id.toLowerCase().includes("embedding"));

    return NextResponse.json({
      connected: models.length > 0,
      baseUrl: clean,
      models,
    });
  } catch {
    return NextResponse.json({
      connected: false,
      baseUrl: clean,
      models: [],
    });
  }
}
