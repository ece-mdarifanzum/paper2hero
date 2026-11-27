import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AIProviderError, generateStructuredOutput } from "@/lib/ai-provider";
import {
  AIConfigSchema,
  DEFAULT_AI_CONFIG,
  RelatedWorkDraftSchema,
} from "@/lib/schemas";

const PaperSummaryInputSchema = z.object({
  citeKey: z.string(),
  title: z.string(),
  authors: z.string(),
  year: z.string(),
  modalitiesOrInputs: z.string(),
  methodologyOrFusion: z.string(),
  dataset: z.string(),
  keyResults: z.string(),
  limitations: z.string(),
  tldr: z.string(),
});

const RequestBodySchema = z.object({
  papers: z.array(PaperSummaryInputSchema).min(1).max(12),
  focusTopic: z.string().optional().default(""),
  language: z.enum(["bn", "en"]).default("bn"),
  aiConfig: AIConfigSchema.optional(),
});

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = RequestBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Select at least 1 paper from the Matrix to generate Related Work.",
          code: "INVALID_INPUT",
        },
        { status: 400 }
      );
    }

    const { papers, focusTopic, language } = parsed.data;
    const aiConfig = parsed.data.aiConfig ?? DEFAULT_AI_CONFIG;

    const systemPrompt = `You are a senior IEEE/NeurIPS academic writing mentor helping an MSc/PhD researcher synthesize a Literature Review ("Related Work") section.

You MUST produce a single JSON object with:
1. "latexDraft": Ready-to-paste Overleaf LaTeX section starting with "\\section{Related Work}".
   - Written in formal, publication-grade Academic English.
   - Cite EVERY provided paper using ONLY its exact provided citeKey in \\cite{citeKey} format (e.g., Author et al.~\\cite{key}).
   - Group and contrast papers thematically (compare methods, datasets, results, and trade-offs) rather than listing one-by-one mechanically.
   - End with a short contrasting limitation sentence bridging toward future work.
2. "banglaWalkthrough": Clear, natural **সহজ বাংলা (Simple Bangla)** walkthrough explaining how the Related Work paragraphs are organized, how the papers compare, and why the transition leads to the research gap.
3. "synthesisThemes": 1 to 3 thematic clusters grouping the cited papers (write "theme" and "comparisonSummary" in ${
      language === "bn" ? "সহজ বাংলা (Simple Bangla)" : "Academic English"
    }, and include exact "paperCiteKeys").
4. "suggestedGapTransition": 1 crisp Academic English closing sentence ("However, none of these approaches...") that the researcher can use to introduce their own thesis/proposed method.

Never invent citeKeys, metrics, or claims not present in the provided paper summaries.`;

    const papersContext = papers
      .map(
        (p, idx) =>
          `[${idx + 1}] citeKey: ${p.citeKey}
Title: ${p.title} (${p.year}) | Authors: ${p.authors}
Inputs/Modalities: ${p.modalitiesOrInputs}
Methodology: ${p.methodologyOrFusion}
Datasets: ${p.dataset}
Key Results: ${p.keyResults}
Limitations: ${p.limitations}
TL;DR: ${p.tldr}`
      )
      .join("\n\n");

    const userPrompt = `${
      focusTopic.trim()
        ? `Researcher's Thesis / Paper Topic: ${focusTopic.trim()}\n\n`
        : ""
    }Synthesize the following ${papers.length} paper(s) into a cohesive Related Work section:

${papersContext}`;

    const draft = await generateStructuredOutput({
      config: aiConfig,
      schema: RelatedWorkDraftSchema,
      schemaName: "RelatedWorkDraft",
      systemPrompt,
      userPrompt,
      temperature: 0.2,
    });

    return NextResponse.json({ draft });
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
      err instanceof Error
        ? err.message
        : "Failed to generate Related Work draft.";
    return NextResponse.json(
      { error: message, code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}
