import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AIProviderError, generateStructuredOutput } from "@/lib/ai-provider";
import { extractPaperFromPdfBuffer } from "@/lib/pdf-parser";
import {
  AIConfigSchema,
  DEFAULT_AI_CONFIG,
  LocalizedPaperContentSchema,
  PaperAnalysisSchema,
  PaperMetadataSchema,
} from "@/lib/schemas";

const EnglishBundleSchema = z.object({
  metadata: PaperMetadataSchema,
  en: LocalizedPaperContentSchema,
});

const BanglaBundleSchema = z.object({
  bn: LocalizedPaperContentSchema,
});

const SYSTEM_PROMPT = `You are Paper2Hero, a senior STEM research mentor helping university students and non-native English researchers (especially Bangla-speaking researchers) master complex academic papers rapidly using Keshav's 3-Pass Reading Method.

You must produce a strictly structured JSON object containing:
1. "metadata": title, authors, year, venue (infer cleanly from header if needed; use "Unknown" only if completely absent).
2. "bn": Complete analysis written in **সহজ বাংলা (Simple, natural, conversational Bangla)**.
   - Write crisp, natural Bangla sentences that an undergrad or MSc student immediately understands.
   - Keep essential English technical terms in parentheses when helpful, e.g., "টেম্পোরাল ফিউশন (Temporal Fusion)".
   - Every analogy in Pass 2 must use relatable everyday examples (traffic, cricket, cooking, hospital triage, classroom, etc.).
   - "glossary" MUST have exactly 5 key technical terms explained simply in Bangla with short analogies.
   - "researchGaps" MUST have exactly 3 concrete, actionable future research ideas.
3. "en": Complete parallel analysis in crisp **Academic English**, matching the same sections, 5-term glossary, and 3 concrete research gaps.

Be faithful to the actual paper text. Do NOT fabricate numerical metrics or dataset names not present in the paper.
- relevanceVerdict rule: Choose "Keep" when the paper proposes a clear, solid method with real experiments/results; "Maybe" if incremental or narrow; "Skip" ONLY if the paper lacks clear methodology or valid evidence.
CRITICAL BREVITY RULE: Keep every single string ultra-concise and scannable so the full JSON stays compact and fast:
- tldr / methodologyOverview / problemStatement: max 2 short sentences.
- keyContributions (3 items), keyResults (3 items), authorLimitations (3 items), pipelineSteps (3 items: Input, Processing, Output), devilsAdvocateQuestions (2 items), glossary (5 items), researchGaps (3 items): keep each field to 1 short sentence (<= 20 words).`;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const rawConfig = formData.get("config");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          error: "No PDF file was uploaded.",
          code: "INVALID_INPUT",
        },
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

    const isLocalModel =
      parsedConfig.provider === "ollama" ||
      parsedConfig.baseUrl.includes("localhost") ||
      parsedConfig.baseUrl.includes("127.0.0.1");

    const arrayBuffer = await file.arrayBuffer();
    const extracted = await extractPaperFromPdfBuffer(
      arrayBuffer,
      isLocalModel ? 11000 : 24000
    );

    const userPrompt = `Analyze the following research paper and return the complete bilingual ("bn" and "en") 3-Pass Reading Guide, Active 4-Question takeaways, and Literature Comparison Matrix row.

Paper Filename: ${file.name}
Total Pages: ${extracted.totalPages}
Sections Extracted: ${extracted.prioritizedSections.join(", ")}

--- PAPER TEXT START ---
${extracted.text}
--- PAPER TEXT END ---`;

    let analysis;
    if (isLocalModel) {
      // Split local inference into two focused calls so 4B-8B models never hit context-length JSON truncation
      const enSystem = `You are Paper2Hero, a senior STEM research mentor using Keshav's 3-Pass Reading Method.
Extract "metadata" and produce the complete "en" analysis in crisp Academic English.
Rules:
- Be faithful to the paper text; never fabricate numbers or datasets.
- relevanceVerdict: "Keep" if solid method + results; "Maybe" if incremental; "Skip" ONLY if lacking methodology/evidence.
- Keep every field concise (1-2 short sentences; <= 20 words per bullet/glossary/gap item).
- glossary: exactly 5 terms. researchGaps: exactly 3 items. pipelineSteps: 3 steps (Input, Processing, Output).`;

      const bnSystem = `You are Paper2Hero, a senior STEM research mentor helping Bangla-speaking students master research papers.
Produce the complete "bn" analysis in **সহজ বাংলা (Simple, natural, conversational Bangla)** with key technical terms in English parentheses, e.g., "টেম্পোরাল ফিউশন (Temporal Fusion)".
Rules:
- Use relatable everyday analogies in Pass 2 (traffic, cricket, cooking, hospital, etc.).
- Be faithful to the paper text; never fabricate numbers or datasets.
- relevanceVerdict: "Keep" if solid method + results; "Maybe" if incremental; "Skip" ONLY if lacking methodology/evidence.
- Keep every field concise (1-2 short sentences; <= 20 words per bullet/glossary/gap item).
- glossary: exactly 5 terms. researchGaps: exactly 3 items. pipelineSteps: 3 steps (Input, Processing, Output).`;

      const enBundle = await generateStructuredOutput({
        config: parsedConfig,
        schema: EnglishBundleSchema,
        schemaName: "Paper2HeroEnglishAnalysis",
        systemPrompt: enSystem,
        userPrompt,
        temperature: 0.2,
      });

      const bnBundle = await generateStructuredOutput({
        config: parsedConfig,
        schema: BanglaBundleSchema,
        schemaName: "Paper2HeroBanglaAnalysis",
        systemPrompt: bnSystem,
        userPrompt,
        temperature: 0.2,
      });

      analysis = PaperAnalysisSchema.parse({
        metadata: enBundle.metadata,
        bn: bnBundle.bn,
        en: enBundle.en,
      });
    } else {
      analysis = await generateStructuredOutput({
        config: parsedConfig,
        schema: PaperAnalysisSchema,
        schemaName: "Paper2HeroAnalysis",
        systemPrompt: SYSTEM_PROMPT,
        userPrompt,
        temperature: 0.2,
      });
    }

    return NextResponse.json({
      analysis,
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
      {
        error: message,
        code: "SERVER_ERROR",
      },
      { status: 500 }
    );
  }
}
