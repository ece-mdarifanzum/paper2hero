import { PaperMetadata, SavedPaper } from "./schemas";

export type ParsedIdentifier =
  | { kind: "arxiv"; arxivId: string; pdfUrl: string; absUrl: string }
  | { kind: "doi"; doi: string }
  | { kind: "pdf-url"; url: string }
  | { kind: "invalid" };

/**
 * Validates that a URL is public HTTP/HTTPS and blocks loopback/private network ranges (SSRF guard).
 */
export function isSafePublicHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host.endsWith(".local") ||
      host === "::1" ||
      host === "[::1]"
    ) {
      return false;
    }
    // Block IPv4 private / link-local / loopback ranges
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const a = Number(ipv4[1]);
      const b = Number(ipv4[2]);
      if (
        a === 10 ||
        a === 127 ||
        a === 0 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168)
      ) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Parses an arXiv ID/URL, DOI/DOI URL, or direct PDF URL from user input.
 */
export function parsePaperIdentifier(rawInput: string): ParsedIdentifier {
  const input = rawInput.trim();
  if (!input) return { kind: "invalid" };

  // 1. arXiv URL or prefix (e.g., arxiv:2305.10601, https://arxiv.org/abs/1706.03762v7, 10.48550/arXiv.2305.10601)
  const arxivUrlMatch = input.match(
    /(?:arxiv\.org\/(?:abs|pdf|html)\/|arxiv:|10\.48550\/arXiv\.)([a-z-]+\/\d{7}|\d{4}\.\d{4,5}(?:v\d+)?)/i
  );
  if (arxivUrlMatch?.[1]) {
    const arxivId = arxivUrlMatch[1].replace(/\.pdf$/i, "");
    return {
      kind: "arxiv",
      arxivId,
      absUrl: `https://arxiv.org/abs/${arxivId}`,
      pdfUrl: `https://arxiv.org/pdf/${arxivId}.pdf`,
    };
  }

  // Bare modern arXiv ID (e.g., 1706.03762 or 2305.10601v2)
  const bareArxiv = input.match(/^(\d{4}\.\d{4,5}(?:v\d+)?)$/);
  if (bareArxiv?.[1]) {
    const arxivId = bareArxiv[1];
    return {
      kind: "arxiv",
      arxivId,
      absUrl: `https://arxiv.org/abs/${arxivId}`,
      pdfUrl: `https://arxiv.org/pdf/${arxivId}.pdf`,
    };
  }

  // 2. DOI URL or bare DOI (e.g., https://doi.org/10.1109/..., doi:10..., 10.1038/...)
  const doiMatch = input.match(
    /(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)?(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)/i
  );
  if (doiMatch?.[1] && !/^https?:\/\//i.test(doiMatch[1])) {
    return { kind: "doi", doi: doiMatch[1].replace(/[.,;)]+$/, "") };
  }

  // 3. Direct public HTTP/HTTPS PDF URL
  if (/^https?:\/\//i.test(input) && isSafePublicHttpUrl(input)) {
    return { kind: "pdf-url", url: input };
  }

  return { kind: "invalid" };
}

function makeCiteKey(metadata: PaperMetadata, fallbackSuffix = "paper"): string {
  const firstAuthorToken =
    metadata.authors
      .split(/[,;&]|\band\b/i)[0]
      ?.trim()
      .split(/\s+/)
      .pop()
      ?.replace(/[^a-zA-Z0-9]/g, "")
      .toLowerCase() || "author";

  const yearMatch = metadata.year.match(/\d{4}/)?.[0] || "2025";
  const titleWord =
    metadata.title
      .split(/\s+/)
      .find(
        (w) =>
          w.length > 3 &&
          !/^(the|for|and|with|from|into|using|via|towards)$/i.test(w)
      )
      ?.replace(/[^a-zA-Z0-9]/g, "")
      .toLowerCase() || fallbackSuffix;

  return `${firstAuthorToken}${yearMatch}${titleWord}`;
}

function escapeBibValue(val: string): string {
  return val
    .replace(/\r?\n/g, " ")
    .replace(/\s+/g, " ")
    .replace(/([{}])/g, "\\$1")
    .trim();
}

export interface BibtexInput {
  metadata: PaperMetadata;
  arxivId?: string;
  doi?: string;
  url?: string;
}

/**
 * Builds a clean, Overleaf-ready BibTeX entry from paper metadata + identifiers.
 */
export function buildBibtexEntry(input: BibtexInput): string {
  const { metadata, arxivId, doi, url } = input;
  const citeKey = makeCiteKey(metadata);
  const year = metadata.year.match(/\d{4}/)?.[0] || metadata.year || "2025";
  const isArxiv = Boolean(arxivId) || /arxiv/i.test(metadata.venue);
  const entryType = isArxiv ? "article" : "inproceedings";

  const fields: string[] = [
    `  title={${escapeBibValue(metadata.title)}}`,
    `  author={${escapeBibValue(metadata.authors)}}`,
    `  year={${escapeBibValue(year)}}`,
  ];

  if (arxivId) {
    fields.push(`  journal={arXiv preprint arXiv:${escapeBibValue(arxivId)}}`);
    fields.push(`  eprint={${escapeBibValue(arxivId)}}`);
    fields.push(`  archivePrefix={arXiv}`);
  } else if (metadata.venue && !/^unknown$/i.test(metadata.venue.trim())) {
    const venueKey = entryType === "article" ? "journal" : "booktitle";
    fields.push(`  ${venueKey}={${escapeBibValue(metadata.venue)}}`);
  }

  if (doi) {
    fields.push(`  doi={${escapeBibValue(doi)}}`);
  }
  if (url) {
    fields.push(`  url={${escapeBibValue(url)}}`);
  }

  return `@${entryType}{${citeKey},\n${fields.join(",\n")}\n}`;
}

export function getPaperBibtex(paper: SavedPaper): string {
  if (paper.bibtex?.trim()) return paper.bibtex;
  return buildBibtexEntry({
    metadata: paper.analysis.metadata,
    arxivId: paper.arxivId,
    doi: paper.doi,
    url: paper.sourceUrl,
  });
}

export function extractBibtexCiteKey(bibtex: string): string {
  const match = bibtex.match(/^@\w+\s*\{\s*([^,\s]+)\s*,/m);
  return match?.[1]?.trim() || "ref2025";
}

export function generateAllBibtex(papers: SavedPaper[]): string {
  return papers.map(getPaperBibtex).join("\n\n");
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = "text/plain;charset=utf-8;"
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
