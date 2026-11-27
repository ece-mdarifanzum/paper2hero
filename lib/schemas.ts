import { z } from "zod";

export const AIProviderTypeSchema = z.enum([
  "ollama",
  "gemini",
  "openai-compatible",
]);
export type AIProviderType = z.infer<typeof AIProviderTypeSchema>;

export const AIConfigSchema = z.object({
  provider: AIProviderTypeSchema.default("ollama"),
  baseUrl: z.string().trim().default("http://localhost:11434"),
  apiKey: z.string().optional().default(""),
  model: z.string().trim().default("qwen3:8b"),
});
export type AIConfig = z.infer<typeof AIConfigSchema>;

export const DEFAULT_AI_CONFIG: AIConfig = {
  provider: "ollama",
  baseUrl: "http://localhost:11434",
  apiKey: "",
  model: "qwen3:8b",
};

export const PaperMetadataSchema = z.object({
  title: z.string(),
  authors: z.string(),
  year: z.string(),
  venue: z.string(),
});

export const Pass1Schema = z.object({
  tldr: z.string(),
  problemStatement: z.string(),
  keyContributions: z.array(z.string()).min(1),
  relevanceVerdict: z.enum(["Keep", "Maybe", "Skip"]),
  relevanceReason: z.string(),
});

export const MethodStepSchema = z.object({
  stage: z.enum(["Input", "Processing", "Output"]),
  title: z.string(),
  explanation: z.string(),
  analogy: z.string(),
});

export const GlossaryTermSchema = z.object({
  term: z.string(),
  englishTerm: z.string(),
  simpleExplanation: z.string(),
  analogy: z.string(),
});

export const Pass2Schema = z.object({
  methodologyOverview: z.string(),
  pipelineSteps: z.array(MethodStepSchema).min(1),
  datasetAndMetrics: z.object({
    datasets: z.array(z.string()),
    metrics: z.array(z.string()),
    setupSummary: z.string(),
  }),
  keyResults: z.array(z.string()).min(1),
  glossary: z.array(GlossaryTermSchema).min(1),
});

export const DevilsAdvocateQuestionSchema = z.object({
  question: z.string(),
  whyItMatters: z.string(),
});

export const ResearchGapSchema = z.object({
  title: z.string(),
  description: z.string(),
  concreteNextStep: z.string(),
});

export const Pass3Schema = z.object({
  authorLimitations: z.array(z.string()).min(1),
  devilsAdvocateQuestions: z.array(DevilsAdvocateQuestionSchema).min(1),
  researchGaps: z.array(ResearchGapSchema).min(1),
});

export const FourQuestionsSchema = z.object({
  exactProblem: z.string(),
  whyPreviousFailed: z.string(),
  secretSauce: z.string(),
  limitsAndFailure: z.string(),
});

export const MatrixRowSchema = z.object({
  paperTitleAndYear: z.string(),
  modalitiesOrInputs: z.string(),
  methodologyOrFusion: z.string(),
  dataset: z.string(),
  keyResults: z.string(),
  limitations: z.string(),
});

export const LocalizedPaperContentSchema = z.object({
  pass1: Pass1Schema,
  pass2: Pass2Schema,
  pass3: Pass3Schema,
  fourQuestions: FourQuestionsSchema,
  matrixRow: MatrixRowSchema,
});

export const PaperAnalysisSchema = z.object({
  metadata: PaperMetadataSchema,
  bn: LocalizedPaperContentSchema,
  en: LocalizedPaperContentSchema,
});

export type PaperMetadata = z.infer<typeof PaperMetadataSchema>;
export type Pass1Data = z.infer<typeof Pass1Schema>;
export type Pass2Data = z.infer<typeof Pass2Schema>;
export type Pass3Data = z.infer<typeof Pass3Schema>;
export type FourQuestionsData = z.infer<typeof FourQuestionsSchema>;
export type MatrixRowData = z.infer<typeof MatrixRowSchema>;
export type LocalizedPaperContent = z.infer<typeof LocalizedPaperContentSchema>;
export type PaperAnalysis = z.infer<typeof PaperAnalysisSchema>;

export const CodeMappingItemSchema = z.object({
  id: z.string(),
  paperConcept: z.string(),
  equationOrFormula: z.string(),
  filePath: z.string(),
  symbolName: z.string(),
  codeSnippet: z.string(),
  explanation: z.string(),
  lineHint: z.string(),
});

export const CodeMappingResponseSchema = z.object({
  repoSummary: z.string(),
  mappings: z.array(CodeMappingItemSchema).min(1),
});

export const RelatedWorkThemeSchema = z.object({
  theme: z.string(),
  paperCiteKeys: z.array(z.string()).min(1),
  comparisonSummary: z.string(),
});

export const RelatedWorkDraftSchema = z.object({
  latexDraft: z.string(),
  banglaWalkthrough: z.string(),
  synthesisThemes: z.array(RelatedWorkThemeSchema).min(1),
  suggestedGapTransition: z.string(),
});

export type CodeMappingItem = z.infer<typeof CodeMappingItemSchema>;
export type CodeMappingResponse = z.infer<typeof CodeMappingResponseSchema>;
export type RelatedWorkTheme = z.infer<typeof RelatedWorkThemeSchema>;
export type RelatedWorkDraft = z.infer<typeof RelatedWorkDraftSchema>;

export type LanguageMode = "bn" | "en";

export interface SavedPaper {
  id: string;
  fileName: string;
  analyzedAt: string;
  isDemo?: boolean;
  pdfUrl?: string;
  sourceUrl?: string;
  arxivId?: string;
  doi?: string;
  bibtex?: string;
  providerUsed: string;
  modelUsed: string;
  pageCount?: number;
  extractedCharCount?: number;
  analysis: PaperAnalysis;
  userFourQuestions: {
    bn: FourQuestionsData;
    en: FourQuestionsData;
  };
  mastered: boolean;
  codeMappings?: {
    repoUrl: string;
    language: LanguageMode;
    data: CodeMappingResponse;
  };
}

/**
 * Converts a Zod schema into a clean, inlined JSON Schema compatible with
 * Ollama `format`, Gemini `responseJsonSchema`, LM Studio GBNF, and OpenAI strict mode.
 */
export function zodToCleanJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const raw = z.toJSONSchema(schema, { reused: "inline" }) as Record<
    string,
    unknown
  >;
  const stripMeta = (node: unknown): unknown => {
    if (Array.isArray(node)) {
      return node.map(stripMeta);
    }
    if (node && typeof node === "object") {
      const obj = node as Record<string, unknown>;
      const cleaned: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(obj)) {
        if (k === "$schema" || k === "minItems" || k === "maxItems") continue;
        cleaned[k] = stripMeta(v);
      }
      return cleaned;
    }
    return node;
  };
  return stripMeta(raw) as Record<string, unknown>;
}
