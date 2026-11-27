import { NextRequest, NextResponse } from "next/server";
import { AIProviderError } from "@/lib/ai-provider";
import { buildBibtexEntry } from "@/lib/bibtex";
import { analyzeExtractedPaper, isLocalAIConfig } from "@/lib/paper-analyzer";
import { extractPaperFromPdfBuffer } from "@/lib/pdf-parser";
import { AIConfigSchema, DEFAULT_AI_CONFIG } from "@/lib/schemas";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const rawConfig = formData.get("config");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No PDF file was uploaded.", code: "INVALID_INPUT" },
        { status: 400 }
      );
    }

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return NextResponse.json(
        {
          error: "Please upload a valid PDF (.pdf) research paper.",
          code: "INVALID_INPUT",
        },
        { status: 400 }
      );
    }

    if (file.size > 25 * 1024 * 1024) {
      return NextResponse.json(
        {
          error: "PDF file exceeds the 25 MB upload limit.",
          code: "INVALID_INPUT",
        },
        { status: 400 }
      );
    }

    let parsedConfig = DEFAULT_AI_CONFIG;
    if (typeof rawConfig === "string" && rawConfig.trim()) {
      try {
        parsedConfig = AIConfigSchema.parse(JSON.parse(rawConfig));
      } catch {
        return NextResponse.json(
          { error: "Invalid AI provider configuration.", code: "INVALID_INPUT" },
          { status: 400 }
        );
      }
    }

    const arrayBuffer = await file.arrayBuffer();
    const extracted = await extractPaperFromPdfBuffer(
      arrayBuffer,
      isLocalAIConfig(parsedConfig) ? 11000 : 24000
    );

    const analysis = await analyzeExtractedPaper({
      extracted,
      sourceLabel: `Paper Filename: ${file.name}`,
      aiConfig: parsedConfig,
    });

    const bibtex = buildBibtexEntry({ metadata: analysis.metadata });

    return NextResponse.json({
      analysis,
      bibtex,
      meta: {
        totalPages: extracted.totalPages,
        rawCharCount: extracted.rawCharCount,
        wasTruncated: extracted.wasTruncated,
        prioritizedSections: extracted.prioritizedSections,
        providerUsed: parsedConfig.provider,
        modelUsed: parsedConfig.model,
      },
    });
  } catch (err) {
    if (err instanceof AIProviderError) {
      const statusMap: Record<string, number> = {
        OLLAMA_OFFLINE: 503,
        MODEL_NOT_FOUND: 404,
        AUTH_ERROR: 401,
        RATE_LIMIT: 429,
        INVALID_RESPONSE: 502,
        NETWORK_ERROR: 502,
      };
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          provider: err.provider,
          hint: err.hint,
        },
        { status: statusMap[err.code] ?? 500 }
      );
    }

    const message =
      err instanceof Error ? err.message : "Failed to analyze PDF paper.";
    return NextResponse.json(
      { error: message, code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}
