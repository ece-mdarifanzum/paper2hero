import { z } from "zod";
import { generateStructuredOutput } from "./ai-provider";
import { ExtractedPdfResult } from "./pdf-parser";
import {
  AIConfig,
  LocalizedPaperContentSchema,
  PaperAnalysis,
  PaperAnalysisSchema,
  PaperMetadataSchema,
} from "./schemas";

const EnglishBundleSchema = z.object({
  metadata: PaperMetadataSchema,
  en: LocalizedPaperContentSchema,
});

const BanglaBundleSchema = z.object({
  bn: LocalizedPaperContentSchema,
});

const CLOUD_SYSTEM_PROMPT = `You are Paper2Hero, a senior STEM research mentor helping university students and non-native English researchers (especially Bangla-speaking researchers) master complex academic papers rapidly using Keshav's 3-Pass Reading Method.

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

export function isLocalAIConfig(config: AIConfig): boolean {
  return (
    config.provider === "ollama" ||
    config.baseUrl.includes("localhost") ||
    config.baseUrl.includes("127.0.0.1")
  );
}

/**
 * Shared analysis pipeline used by both PDF Upload (/api/analyze) and arXiv/DOI Import (/api/import-paper).
 */
export async function analyzeExtractedPaper(params: {
  extracted: ExtractedPdfResult;
  sourceLabel: string;
  aiConfig: AIConfig;
  metadataHint?: string;
}): Promise<PaperAnalysis> {
  const { extracted, sourceLabel, aiConfig, metadataHint } = params;
  const isLocalModel = isLocalAIConfig(aiConfig);

  const userPrompt = `Analyze the following research paper and return the complete bilingual ("bn" and "en") 3-Pass Reading Guide, Active 4-Question takeaways, and Literature Comparison Matrix row.

Source: ${sourceLabel}
Total Pages: ${extracted.totalPages}
Sections Extracted: ${extracted.prioritizedSections.join(", ")}
${metadataHint ? `\nKnown Metadata Hint:\n${metadataHint}\n` : ""}
--- PAPER TEXT START ---
${extracted.text}
--- PAPER TEXT END ---`;

  if (isLocalModel) {
    const enSystem = `You are Paper2Hero, a senior STEM research mentor using Keshav's 3-Pass Reading Method.
Extract "metadata" and produce the complete "en" analysis in crisp Academic English.
Rules:
- Be faithful to the paper text; never fabricate numbers or datasets.
- relevanceVerdict: "Keep" if solid method + results; "Maybe" if incremental; "Skip" ONLY if lacking methodology/evidence.
- Keep every field concise (1-2 short sentences; <= 20 words per bullet/glossary/gap item).
- glossary: 5 terms. researchGaps: 3 items. pipelineSteps: 3 steps (Input, Processing, Output).`;

    const bnSystem = `You are Paper2Hero, a senior STEM research mentor helping Bangla-speaking students master research papers.
Produce the complete "bn" analysis in **সহজ বাংলা (Simple, natural, conversational Bangla)** with key technical terms in English parentheses, e.g., "টেম্পোরাল ফিউশন (Temporal Fusion)".
Rules:
- Use relatable everyday analogies in Pass 2 (traffic, cricket, cooking, hospital, etc.).
- Be faithful to the paper text; never fabricate numbers or datasets.
- relevanceVerdict: "Keep" if solid method + results; "Maybe" if incremental; "Skip" ONLY if lacking methodology/evidence.
- Keep every field concise (1-2 short sentences; <= 20 words per bullet/glossary/gap item).
- glossary: 5 terms. researchGaps: 3 items. pipelineSteps: 3 steps (Input, Processing, Output).`;

    const enBundle = await generateStructuredOutput({
      config: aiConfig,
      schema: EnglishBundleSchema,
      schemaName: "Paper2HeroEnglishAnalysis",
      systemPrompt: enSystem,
      userPrompt,
      temperature: 0.2,
    });

    const bnBundle = await generateStructuredOutput({
      config: aiConfig,
      schema: BanglaBundleSchema,
      schemaName: "Paper2HeroBanglaAnalysis",
      systemPrompt: bnSystem,
      userPrompt,
      temperature: 0.2,
    });

    return PaperAnalysisSchema.parse({
      metadata: enBundle.metadata,
      bn: bnBundle.bn,
      en: enBundle.en,
    });
  }

  return generateStructuredOutput({
    config: aiConfig,
    schema: PaperAnalysisSchema,
    schemaName: "Paper2HeroAnalysis",
    systemPrompt: CLOUD_SYSTEM_PROMPT,
    userPrompt,
    temperature: 0.2,
  });
}
