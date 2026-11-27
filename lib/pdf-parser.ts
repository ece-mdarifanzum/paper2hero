import { extractText } from "unpdf";

export interface ExtractedPdfResult {
  text: string;
  totalPages: number;
  rawCharCount: number;
  wasTruncated: boolean;
  prioritizedSections: string[];
}

const DEFAULT_MAX_CONTEXT_CHARS = 24000;

interface SectionBucket {
  name: string;
  priority: number;
  regex: RegExp;
  budget: number;
}

const PRIORITY_BUCKETS: SectionBucket[] = [
  {
    name: "Abstract",
    priority: 1,
    regex: /\babstract\b/i,
    budget: 2800,
  },
  {
    name: "Introduction",
    priority: 2,
    regex: /\b(1\.?\s*)?(introduction|background)\b/i,
    budget: 4500,
  },
  {
    name: "Methodology",
    priority: 3,
    regex:
      /\b(\d+\.?\s*)?(methodology|method|proposed\s+approach|architecture|framework|model|formulation)\b/i,
    budget: 7500,
  },
  {
    name: "Experiments & Results",
    priority: 4,
    regex:
      /\b(\d+\.?\s*)?(experiments?|experimental\s+setup|evaluation|results?|ablation|discussion)\b/i,
    budget: 5500,
  },
  {
    name: "Conclusion & Limitations",
    priority: 5,
    regex:
      /\b(\d+\.?\s*)?(conclusion|conclusions|limitations|future\s+work)\b/i,
    budget: 3000,
  },
];

/**
 * Normalizes noisy PDF whitespace while keeping paragraph breaks intact.
 */
function cleanPdfText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/**
 * Strips trailing References / Bibliography if present so context budget
 * is never wasted on citation lists.
 */
function stripReferencesSection(text: string): string {
  const refMatch = text.match(
    /\n\s*(?:\d+\.?\s*)?(?:references|bibliography|acknowledg(?:e)?ments)\s*\n/i
  );
  if (refMatch && typeof refMatch.index === "number" && refMatch.index > text.length * 0.45) {
    return text.slice(0, refMatch.index).trim();
  }
  return text;
}

/**
 * Prioritizes key academic sections when a paper exceeds local LLM context budgets.
 */
function prioritizeAcademicSections(
  fullText: string,
  maxChars: number = DEFAULT_MAX_CONTEXT_CHARS
): {
  focusedText: string;
  wasTruncated: boolean;
  prioritizedSections: string[];
} {
  const withoutRefs = stripReferencesSection(fullText);

  if (withoutRefs.length <= maxChars) {
    return {
      focusedText: withoutRefs,
      wasTruncated: withoutRefs.length < fullText.length,
      prioritizedSections: ["Full Paper (References Trimmed)"],
    };
  }

  // Split by probable section headings (numbered or standalone lines)
  const headingRegex =
    /(?:^|\n)((?:[IVX]+\.|\d+(?:\.\d+)*\.?)?\s*(?:Abstract|Introduction|Background|Related Work|Methodology|Method|Proposed [A-Za-z ]+|Architecture|Framework|Model|Experiments?|Experimental Setup|Evaluation|Results?(?: and Discussion)?|Ablation(?: Study)?|Discussion|Limitations|Conclusion(?:s)?|Future Work))\b[^\n]{0,60}/gi;

  const matches: Array<{ title: string; index: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = headingRegex.exec(withoutRefs)) !== null) {
    matches.push({
      title: match[1].trim(),
      index: match.index,
    });
  }

  // Fallback: take front (title/abstract/intro/method) + middle + conclusion
  if (matches.length < 3) {
    const headLen = Math.floor(maxChars * 0.65);
    const tailLen = Math.floor(maxChars * 0.3);
    const head = withoutRefs.slice(0, headLen);
    const tail = withoutRefs.slice(-tailLen);
    return {
      focusedText: `${head}\n\n[...middle sections condensed for context window...]\n\n${tail}`,
      wasTruncated: true,
      prioritizedSections: ["Title & Opening", "Core Sections", "Closing & Results"],
    };
  }

  const headerChunk = withoutRefs.slice(0, Math.min(matches[0].index, 1800)).trim();
  const segments = matches.map((m, idx) => {
    const start = m.index;
    const end = idx + 1 < matches.length ? matches[idx + 1].index : withoutRefs.length;
    return {
      title: m.title,
      content: withoutRefs.slice(start, end).trim(),
    };
  });

  const collected: string[] = [];
  const prioritizedSections: string[] = [];
  if (headerChunk) {
    collected.push(`=== PAPER HEADER ===\n${headerChunk}`);
  }

  let usedChars = headerChunk.length;
  const scale = maxChars / DEFAULT_MAX_CONTEXT_CHARS;

  for (const bucket of PRIORITY_BUCKETS) {
    const matchingSegments = segments.filter((s) => bucket.regex.test(s.title));
    if (matchingSegments.length === 0) continue;

    const combined = matchingSegments.map((s) => s.content).join("\n\n");
    const remainingGlobal = maxChars - usedChars;
    if (remainingGlobal <= 400) break;

    const scaledBudget = Math.max(800, Math.floor(bucket.budget * scale));
    const sliceLimit = Math.min(scaledBudget, remainingGlobal);
    const snippet =
      combined.length > sliceLimit
        ? `${combined.slice(0, sliceLimit)}\n[...section truncated...]`
        : combined;

    collected.push(`=== ${bucket.name.toUpperCase()} ===\n${snippet}`);
    usedChars += snippet.length;
    prioritizedSections.push(bucket.name);
  }

  // Ensure we never return less than a reasonable excerpt
  const result = collected.join("\n\n");
  if (result.length < 2500) {
    return {
      focusedText: withoutRefs.slice(0, maxChars),
      wasTruncated: true,
      prioritizedSections: ["Opening & Core Content"],
    };
  }

  return {
    focusedText: result,
    wasTruncated: true,
    prioritizedSections,
  };
}

/**
 * Extracts text from an uploaded PDF buffer on the server and condenses long papers
 * by prioritizing Abstract, Introduction, Methodology, Experiments, and Conclusion.
 */
export async function extractPaperFromPdfBuffer(
  buffer: ArrayBuffer,
  maxChars: number = DEFAULT_MAX_CONTEXT_CHARS
): Promise<ExtractedPdfResult> {
  const uint8 = new Uint8Array(buffer);
  const { totalPages, text } = await extractText(uint8, { mergePages: true });

  const normalized = cleanPdfText(
    Array.isArray(text) ? text.join("\n\n") : text ?? ""
  );

  if (!normalized || normalized.length < 120) {
    throw new Error(
      "Could not extract readable text from this PDF. It may be a scanned image PDF without embedded text."
    );
  }

  const { focusedText, wasTruncated, prioritizedSections } =
    prioritizeAcademicSections(normalized, maxChars);

  return {
    text: focusedText,
    totalPages: totalPages ?? 1,
    rawCharCount: normalized.length,
    wasTruncated,
    prioritizedSections,
  };
}
