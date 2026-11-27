import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AIProviderError } from "@/lib/ai-provider";
import {
  buildBibtexEntry,
  isSafePublicHttpUrl,
  parsePaperIdentifier,
} from "@/lib/bibtex";
import { analyzeExtractedPaper, isLocalAIConfig } from "@/lib/paper-analyzer";
import { extractPaperFromPdfBuffer } from "@/lib/pdf-parser";
import {
  AIConfigSchema,
  DEFAULT_AI_CONFIG,
  PaperMetadata,
} from "@/lib/schemas";

const RequestSchema = z.object({
  identifier: z.string().min(3),
  config: AIConfigSchema.optional(),
});

const USER_AGENT = "Paper2Hero-Research-Assistant/1.0";
const MAX_PDF_BYTES = 25 * 1024 * 1024;

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchArxivMetadata(arxivId: string): Promise<{
  metadata: PaperMetadata;
  doi?: string;
} | null> {
  try {
    const res = await fetch(
      `https://export.arxiv.org/api/query?id_list=${encodeURIComponent(arxivId)}`,
      {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(12_000),
      }
    );
    if (!res.ok) return null;
    const xml = await res.text();
    const entryMatch = xml.match(/<entry>([\s\S]*?)<\/entry>/i);
    if (!entryMatch?.[1]) return null;
    const entry = entryMatch[1];

    const rawTitle = entry.match(/<title>([\s\S]*?)<\/title>/i)?.[1];
    if (!rawTitle || /^error$/i.test(rawTitle.trim())) return null;

    const title = decodeXmlEntities(rawTitle);
    const authorMatches = Array.from(
      entry.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/gi)
    ).map((m) => decodeXmlEntities(m[1]));

    const authors =
      authorMatches.length > 0 ? authorMatches.join(", ") : "Unknown";
    const published = entry.match(/<published>(\d{4})-/i)?.[1] ?? "2025";
    const journalRef = entry.match(
      /<arxiv:journal_ref[^>]*>([\s\S]*?)<\/arxiv:journal_ref>/i
    )?.[1];
    const doi = entry.match(/<arxiv:doi[^>]*>([\s\S]*?)<\/arxiv:doi>/i)?.[1];

    return {
      metadata: {
        title,
        authors,
        year: published,
        venue: journalRef
          ? decodeXmlEntities(journalRef)
          : `arXiv:${arxivId}`,
      },
      doi: doi ? decodeXmlEntities(doi) : undefined,
    };
  } catch {
    return null;
  }
}

interface CrossrefAuthor {
  given?: string;
  family?: string;
  name?: string;
}

interface CrossrefResponse {
  message?: {
    title?: string[];
    author?: CrossrefAuthor[];
    "container-title"?: string[];
    published?: { "date-parts"?: number[][] };
    "published-print"?: { "date-parts"?: number[][] };
    "published-online"?: { "date-parts"?: number[][] };
    URL?: string;
    link?: Array<{ URL?: string; "content-type"?: string }>;
  };
}

async function fetchDoiMetadataAndPdf(doi: string): Promise<{
  metadata: PaperMetadata | null;
  pdfUrl?: string;
  arxivId?: string;
  sourceUrl: string;
}> {
  const sourceUrl = `https://doi.org/${doi}`;
  let metadata: PaperMetadata | null = null;
  let pdfUrl: string | undefined;
  let arxivId: string | undefined;

  const [crossrefRes, s2Res] = await Promise.allSettled([
    fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(10_000),
    }),
    fetch(
      `https://api.semanticscholar.org/graph/v1/paper/DOI:${encodeURIComponent(
        doi
      )}?fields=title,authors,year,venue,openAccessPdf,externalIds`,
      {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(10_000),
      }
    ),
  ]);

  if (crossrefRes.status === "fulfilled" && crossrefRes.value.ok) {
    const cr = (await crossrefRes.value.json()) as CrossrefResponse;
    const msg = cr.message;
    if (msg?.title?.[0]) {
      const authors = (msg.author ?? [])
        .map((a) =>
          a.name ? a.name : [a.given, a.family].filter(Boolean).join(" ")
        )
        .filter(Boolean)
        .join(", ");
      const dateParts =
        msg.published?.["date-parts"]?.[0] ??
        msg["published-print"]?.["date-parts"]?.[0] ??
        msg["published-online"]?.["date-parts"]?.[0];
      const year = dateParts?.[0] ? String(dateParts[0]) : "2025";
      const venue = msg["container-title"]?.[0] || "Published Paper";

      metadata = {
        title: msg.title[0].replace(/\s+/g, " ").trim(),
        authors: authors || "Unknown",
        year,
        venue,
      };
    }

    const pdfLink = msg?.link?.find(
      (l) =>
        l.URL &&
        (l["content-type"]?.includes("pdf") || /\.pdf($|\?)/i.test(l.URL))
    );
    if (pdfLink?.URL && isSafePublicHttpUrl(pdfLink.URL)) {
      pdfUrl = pdfLink.URL;
    }
  }

  if (s2Res.status === "fulfilled" && s2Res.value.ok) {
    const s2 = (await s2Res.value.json()) as {
      title?: string;
      year?: number;
      venue?: string;
      authors?: Array<{ name?: string }>;
      openAccessPdf?: { url?: string };
      externalIds?: { ArXiv?: string };
    };

    if (!metadata && s2.title) {
      metadata = {
        title: s2.title,
        authors:
          (s2.authors ?? [])
            .map((a) => a.name)
            .filter(Boolean)
            .join(", ") || "Unknown",
        year: s2.year ? String(s2.year) : "2025",
        venue: s2.venue || "Academic Paper",
      };
    }

    if (s2.externalIds?.ArXiv) {
      arxivId = s2.externalIds.ArXiv;
      pdfUrl = `https://arxiv.org/pdf/${arxivId}.pdf`;
    } else if (s2.openAccessPdf?.url && isSafePublicHttpUrl(s2.openAccessPdf.url)) {
      pdfUrl = s2.openAccessPdf.url;
    }
  }

  return { metadata, pdfUrl, arxivId, sourceUrl };
}

async function downloadPdfBuffer(url: string): Promise<ArrayBuffer> {
  if (!isSafePublicHttpUrl(url)) {
    throw new Error("Blocked non-public or invalid PDF URL.");
  }

  const res = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/pdf,*/*;q=0.8",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(30_000),
  });

  if (!res.ok) {
    throw new Error(
      `Failed to download PDF (${res.status} ${res.statusText}).`
    );
  }

  const contentLength = Number(res.headers.get("content-length") || "0");
  if (contentLength > MAX_PDF_BYTES) {
    throw new Error("Remote PDF exceeds the 25 MB size limit.");
  }

  const buf = await res.arrayBuffer();
  if (buf.byteLength > MAX_PDF_BYTES) {
    throw new Error("Remote PDF exceeds the 25 MB size limit.");
  }

  const head = new TextDecoder().decode(new Uint8Array(buf.slice(0, 10)));
  const ctype = res.headers.get("content-type") || "";
  if (!head.startsWith("%PDF-") && !ctype.toLowerCase().includes("pdf")) {
    throw new Error(
      "The target URL did not return a valid PDF document (it may require publisher login)."
    );
  }

  return buf;
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsedReq = RequestSchema.safeParse(rawBody);
    if (!parsedReq.success) {
      return NextResponse.json(
        {
          error: "Please enter a valid arXiv ID/URL, DOI, or PDF URL.",
          code: "INVALID_INPUT",
        },
        { status: 400 }
      );
    }

    const aiConfig = parsedReq.data.config ?? DEFAULT_AI_CONFIG;
    const idInfo = parsePaperIdentifier(parsedReq.data.identifier);

    if (idInfo.kind === "invalid") {
      return NextResponse.json(
        {
          error:
            "Unrecognized paper link. Paste an arXiv ID/URL (e.g. 2305.10601), a DOI (e.g. 10.48550/arXiv.2305.10601), or a direct public PDF URL.",
          code: "INVALID_INPUT",
        },
        { status: 400 }
      );
    }

    let pdfUrl: string | undefined;
    let sourceUrl = "";
    let arxivId: string | undefined;
    let doi: string | undefined;
    let knownMetadata: PaperMetadata | null = null;
    let fileName = "imported-paper.pdf";

    if (idInfo.kind === "arxiv") {
      arxivId = idInfo.arxivId;
      pdfUrl = idInfo.pdfUrl;
      sourceUrl = idInfo.absUrl;
      fileName = `arXiv_${arxivId.replace(/\//g, "_")}.pdf`;
      const metaRes = await fetchArxivMetadata(arxivId);
      if (metaRes) {
        knownMetadata = metaRes.metadata;
        doi = metaRes.doi;
      }
    } else if (idInfo.kind === "doi") {
      doi = idInfo.doi;
      const doiData = await fetchDoiMetadataAndPdf(doi);
      knownMetadata = doiData.metadata;
      pdfUrl = doiData.pdfUrl;
      arxivId = doiData.arxivId;
      sourceUrl = doiData.sourceUrl;
      fileName = `${doi.replace(/[^a-zA-Z0-9._-]/g, "_")}.pdf`;

      if (!pdfUrl) {
        const fallbackBibtex = knownMetadata
          ? buildBibtexEntry({
              metadata: knownMetadata,
              doi,
              url: sourceUrl,
            })
          : undefined;
        return NextResponse.json(
          {
            error: knownMetadata
              ? `Found "${knownMetadata.title}", but no open-access PDF URL is available for this DOI.`
              : `No open-access PDF could be resolved for DOI ${doi}.`,
            code: "PAYWALLED_DOI",
            hint: "Download the PDF from your university library/publisher and drop it into the PDF upload zone above. Ready BibTeX is included if needed.",
            bibtex: fallbackBibtex,
            metadata: knownMetadata,
          },
          { status: 422 }
        );
      }
    } else {
      pdfUrl = idInfo.url;
      sourceUrl = idInfo.url;
      const tail = idInfo.url.split("/").pop()?.split("?")[0];
      if (tail && tail.toLowerCase().endsWith(".pdf")) {
        fileName = tail;
      }
    }

    let pdfBuffer: ArrayBuffer;
    try {
      pdfBuffer = await downloadPdfBuffer(pdfUrl!);
    } catch (downloadErr) {
      const msg =
        downloadErr instanceof Error
          ? downloadErr.message
          : "Failed to fetch remote PDF.";
      const fallbackBibtex = knownMetadata
        ? buildBibtexEntry({
            metadata: knownMetadata,
            arxivId,
            doi,
            url: sourceUrl,
          })
        : undefined;
      return NextResponse.json(
        {
          error: msg,
          code: "PDF_FETCH_ERROR",
          hint: "If the publisher blocks automated downloads, save the PDF manually and upload it directly.",
          bibtex: fallbackBibtex,
        },
        { status: 422 }
      );
    }

    const extracted = await extractPaperFromPdfBuffer(
      pdfBuffer,
      isLocalAIConfig(aiConfig) ? 11000 : 24000
    );

    const metadataHint = knownMetadata
      ? `Title: ${knownMetadata.title}\nAuthors: ${knownMetadata.authors}\nYear: ${knownMetadata.year}\nVenue: ${knownMetadata.venue}`
      : undefined;

    const analysis = await analyzeExtractedPaper({
      extracted,
      sourceLabel: sourceUrl || fileName,
      aiConfig,
      metadataHint,
    });

    // Prefer exact authoritative metadata from arXiv / Crossref when available
    if (knownMetadata) {
      analysis.metadata = knownMetadata;
    }

    const bibtex = buildBibtexEntry({
      metadata: analysis.metadata,
      arxivId,
      doi,
      url: sourceUrl,
    });

    return NextResponse.json({
      analysis,
      bibtex,
      meta: {
        fileName,
        sourceUrl,
        pdfProxyUrl: `/api/pdf-proxy?url=${encodeURIComponent(pdfUrl!)}`,
        arxivId,
        doi,
        totalPages: extracted.totalPages,
        rawCharCount: extracted.rawCharCount,
        wasTruncated: extracted.wasTruncated,
        prioritizedSections: extracted.prioritizedSections,
        providerUsed: aiConfig.provider,
        modelUsed: aiConfig.model,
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
      err instanceof Error ? err.message : "Failed to import paper.";
    return NextResponse.json(
      { error: message, code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}
