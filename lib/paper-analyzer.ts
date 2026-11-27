import { z } from "zod";
import { generateStructuredOutput } from "./ai-provider";
import { ExtractedPdfResult } from "./pdf-parser";
import {
  AIConfig,
  FourQuestionsSchema,
  MatrixRowSchema,
  PaperAnalysis,
  PaperAnalysisSchema,
  PaperMetadataSchema,
  Pass1Schema,
  Pass2Schema,
  Pass3Schema,
} from "./schemas";

const EnCoreSchema = z.object({
  metadata: PaperMetadataSchema,
  pass1: Pass1Schema,
  pass2: Pass2Schema,
});

const EnDeepSchema = z.object({
  pass3: Pass3Schema,
  fourQuestions: FourQuestionsSchema,
  matrixRow: MatrixRowSchema,
});

const BnCoreSchema = z.object({
  pass1: Pass1Schema,
  pass2: Pass2Schema,
});

const BnDeepSchema = z.object({
  pass3: Pass3Schema,
  fourQuestions: FourQuestionsSchema,
  matrixRow: MatrixRowSchema,
});

const CLOUD_SYSTEM_PROMPT = `You are Paper2Hero, a senior STEM research mentor helping university students and non-native English researchers (especially Bangla-speaking researchers) master complex academic papers rapidly using Keshav's 3-Pass Reading Method.

You must produce a strictly structured JSON object containing:
1. "metadata": title, authors, year, venue (infer cleanly from header if needed; use "Unknown" only if completely absent).
2. "bn": Complete analysis written in **সহজ বাংলা (Simple, natural, conversational Bangla)**.
   - Write crisp, natural Bangla sentences that an undergrad or MSc student immediately understands.
   - Keep essential English technical terms in parentheses when helpful, e.g., "টেম্পোরাল ফিউশন (Temporal Fusion)".
   - Every analogy in Pass 2 must use relatable everyday examples (traffic, cricket, cooking, hospital triage, classroom, etc.).
   - "glossary" MUST have 5 key technical terms explained simply in Bangla with short analogies.
   - "researchGaps" MUST have 3 concrete, actionable future research ideas.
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

  const userPrompt = `Analyze the following research paper carefully.

Source: ${sourceLabel}
Total Pages: ${extracted.totalPages}
Sections Extracted: ${extracted.prioritizedSections.join(", ")}
${metadataHint ? `\nKnown Metadata Hint:\n${metadataHint}\n` : ""}
--- PAPER TEXT START ---
${extracted.text}
--- PAPER TEXT END ---`;

  if (isLocalModel) {
    // 4 compact focused calls keep each response ~500-900 tokens (never truncating 8K local context)
    const enRules = `Be faithful to the paper text; never fabricate numbers or datasets. Write crisp Academic English (1-2 short sentences; <= 18 words per item).`;
    const bnRules = `Write natural **সহজ বাংলা (Simple Bangla)** with key technical terms in English parentheses, e.g., "টেম্পোরাল ফিউশন (Temporal Fusion)". Never fabricate numbers or datasets. Keep every item crisp (1-2 short sentences; <= 18 words per item).`;

    const enCore = await generateStructuredOutput({
      config: aiConfig,
      schema: EnCoreSchema,
      schemaName: "Paper2HeroEnCore",
      systemPrompt: `You are Paper2Hero. Extract "metadata", "pass1" (use "Keep" if solid method/results, "Maybe" if narrow, "Skip" ONLY if lacking evidence), and "pass2" (3 pipelineSteps: Input/Processing/Output with everyday analogies; 3 keyResults; 5 glossary terms). ${enRules}`,
      userPrompt,
      temperature: 0.2,
    });

    const enDeep = await generateStructuredOutput({
      config: aiConfig,
      schema: EnDeepSchema,
      schemaName: "Paper2HeroEnDeep",
      systemPrompt: `You are Paper2Hero. Extract "pass3" (3 authorLimitations, 2 devilsAdvocateQuestions, 3 concrete researchGaps), "fourQuestions", and "matrixRow" (short concise cells). ${enRules}`,
      userPrompt,
      temperature: 0.2,
    });

    const bnCore = await generateStructuredOutput({
      config: aiConfig,
      schema: BnCoreSchema,
      schemaName: "Paper2HeroBnCore",
      systemPrompt: `You are Paper2Hero. Produce Bangla "pass1" (use "Keep" if solid method/results, "Maybe" if narrow, "Skip" ONLY if lacking evidence) and "pass2" (3 pipelineSteps: Input/Processing/Output with relatable everyday analogies; 3 keyResults; 5 glossary terms). ${bnRules}`,
      userPrompt,
      temperature: 0.2,
    });

    const bnDeep = await generateStructuredOutput({
      config: aiConfig,
      schema: BnDeepSchema,
      schemaName: "Paper2HeroBnDeep",
      systemPrompt: `You are Paper2Hero. Produce Bangla "pass3" (3 authorLimitations, 2 devilsAdvocateQuestions, 3 concrete researchGaps), "fourQuestions", and "matrixRow" (short concise cells). ${bnRules}`,
      userPrompt,
      temperature: 0.2,
    });

    return PaperAnalysisSchema.parse({
      metadata: enCore.metadata,
      en: {
        pass1: enCore.pass1,
        pass2: enCore.pass2,
        pass3: enDeep.pass3,
        fourQuestions: enDeep.fourQuestions,
        matrixRow: enDeep.matrixRow,
      },
      bn: {
        pass1: bnCore.pass1,
        pass2: bnCore.pass2,
        pass3: bnDeep.pass3,
        fourQuestions: bnDeep.fourQuestions,
        matrixRow: bnDeep.matrixRow,
      },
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
