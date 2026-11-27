"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  BookMarked,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Languages,
  Loader2,
  PenTool,
  Sparkles,
  Table2,
  Trash2,
  Wand2,
} from "lucide-react";
import {
  downloadTextFile,
  extractBibtexCiteKey,
  generateAllBibtex,
  getPaperBibtex,
} from "@/lib/bibtex";
import { DEMO_PAPER_ID, DEMO_RELATED_WORK } from "@/lib/demo-data";
import {
  downloadCsvFile,
  generateCsvContent,
  generateLatexTable,
  generateMarkdownTable,
} from "@/lib/export-utils";
import {
  AIConfig,
  LanguageMode,
  RelatedWorkDraft,
  SavedPaper,
} from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface ComparisonMatrixProps {
  papers: SavedPaper[];
  language: LanguageMode;
  aiConfig: AIConfig;
  onChangeLanguage: (lang: LanguageMode) => void;
  onOpenPaper: (id: string) => void;
  onDeletePaper: (id: string) => void;
  onTryDemo: () => void;
  onOpenSettings: () => void;
}

export function ComparisonMatrix({
  papers,
  language,
  aiConfig,
  onChangeLanguage,
  onOpenPaper,
  onDeletePaper,
  onTryDemo,
  onOpenSettings,
}: ComparisonMatrixProps) {
  const [copiedType, setCopiedType] = useState<
    "latex" | "markdown" | "rw-latex" | "rw-gap" | null
  >(null);
  const [showLatexPreview, setShowLatexPreview] = useState(false);

  // Selection for Related Work Synthesizer (by default includes all current papers unless deselected)
  const [deselectedIds, setDeselectedIds] = useState<string[]>([]);
  const selectedPapers = useMemo(
    () => papers.filter((p) => !deselectedIds.includes(p.id)),
    [papers, deselectedIds]
  );

  const [focusTopic, setFocusTopic] = useState("");
  const [generatingRw, setGeneratingRw] = useState(false);
  const [rwError, setRwError] = useState<{
    message: string;
    hint?: string;
  } | null>(null);
  const [rwDraft, setRwDraft] = useState<RelatedWorkDraft | null>(null);

  const latexCode =
    papers.length > 0 ? generateLatexTable(papers, language) : "";

  const copyWithFeedback = (
    text: string,
    kind: "latex" | "markdown" | "rw-latex" | "rw-gap"
  ) => {
    navigator.clipboard.writeText(text);
    setCopiedType(kind);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleDownloadCsv = () => {
    if (!papers.length) return;
    const csv = generateCsvContent(papers, language);
    downloadCsvFile("paper2hero-literature-matrix.csv", csv);
  };

  const handleDownloadBibtex = () => {
    if (!papers.length) return;
    const bib = generateAllBibtex(papers);
    downloadTextFile("paper2hero-references.bib", bib);
  };

  const toggleSelectPaper = (id: string) => {
    setDeselectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedPapers.length === papers.length) {
      setDeselectedIds(papers.map((p) => p.id));
    } else {
      setDeselectedIds([]);
    }
  };

  const handleGenerateRelatedWork = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (selectedPapers.length === 0) return;

    setGeneratingRw(true);
    setRwError(null);

    try {
      const payloadPapers = selectedPapers.map((p) => {
        const bib = getPaperBibtex(p);
        const citeKey = extractBibtexCiteKey(bib);
        const row = p.analysis.en.matrixRow;
        return {
          citeKey,
          title: p.analysis.metadata.title,
          authors: p.analysis.metadata.authors,
          year: p.analysis.metadata.year,
          modalitiesOrInputs: row.modalitiesOrInputs,
          methodologyOrFusion: row.methodologyOrFusion,
          dataset: row.dataset,
          keyResults: row.keyResults,
          limitations: row.limitations,
          tldr: p.analysis.en.pass1.tldr,
        };
      });

      const res = await fetch("/api/related-work", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          papers: payloadPapers,
          focusTopic,
          language,
          aiConfig,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setRwError({
          message: data.error || "Failed to generate Related Work draft.",
          hint: data.hint,
        });
        return;
      }

      setRwDraft(data.draft as RelatedWorkDraft);
    } catch (err) {
      setRwError({
        message:
          err instanceof Error
            ? err.message
            : "Network error generating Related Work draft.",
      });
    } finally {
      setGeneratingRw(false);
    }
  };

  const allSelected =
    papers.length > 0 && selectedPapers.length === papers.length;

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 space-y-5">
      {/* Header + Export Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Table2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-lg font-bold text-foreground">
              Auto-Synced Literature Review Matrix
            </h1>
            <Badge variant="default">{papers.length} papers</Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Automatically populated from every paper you analyze. Export LaTeX/CSV/.bib or synthesize a Related Work draft with <code className="font-mono">\cite&#123;&#125;</code> keys.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Language Switch */}
          <div className="inline-flex items-center rounded-xl border border-border bg-muted/50 p-0.5 mr-1">
            <button
              type="button"
              onClick={() => onChangeLanguage("bn")}
              className={cn(
                "flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer font-bangla",
                language === "bn"
                  ? "bg-indigo-600 text-white"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Languages className="h-3.5 w-3.5" />
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage("en")}
              className={cn(
                "rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer",
                language === "en"
                  ? "bg-indigo-600 text-white"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              English
            </button>
          </div>

          <Button
            size="sm"
            onClick={() => copyWithFeedback(latexCode, "latex")}
            disabled={papers.length === 0}
          >
            {copiedType === "latex" ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <FileCode2 className="h-3.5 w-3.5" />
            )}
            {copiedType === "latex" ? "Copied LaTeX!" : "Copy LaTeX Table"}
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              copyWithFeedback(
                generateMarkdownTable(papers, language),
                "markdown"
              )
            }
            disabled={papers.length === 0}
          >
            {copiedType === "markdown" ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedType === "markdown" ? "Copied Markdown!" : "Copy Markdown"}
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleDownloadCsv}
            disabled={papers.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            Download CSV
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleDownloadBibtex}
            disabled={papers.length === 0}
            title="Download combined .bib file for Overleaf"
          >
            <BookMarked className="h-3.5 w-3.5" />
            Download .bib
          </Button>

          {papers.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowLatexPreview((v) => !v)}
            >
              {showLatexPreview ? "Hide LaTeX" : "Preview LaTeX"}
            </Button>
          )}
        </div>
      </div>

      {/* Optional Overleaf LaTeX Preview */}
      {showLatexPreview && papers.length > 0 && (
        <div className="rounded-2xl border border-border bg-slate-950 p-4 text-slate-100 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Overleaf LaTeX Output (booktabs format)</span>
            <button
              type="button"
              onClick={() => copyWithFeedback(latexCode, "latex")}
              className="text-indigo-400 hover:text-indigo-300 cursor-pointer"
            >
              Copy snippet
            </button>
          </div>
          <pre className="overflow-x-auto font-mono text-xs leading-relaxed">
            {latexCode}
          </pre>
        </div>
      )}

      {/* Matrix Table or Empty State */}
      {papers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center space-y-4">
          <Table2 className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">
              Your Comparison Matrix is Empty
            </h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Upload a PDF paper or load the Demo Paper to automatically populate your structured literature review table.
            </p>
          </div>
          <Button onClick={onTryDemo}>
            <Sparkles className="h-4 w-4" />
            Try Demo Paper
          </Button>
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 w-10">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        aria-label="Select all papers for Related Work"
                        className="h-4 w-4 rounded border-border accent-indigo-600 cursor-pointer"
                      />
                    </th>
                    <th className="px-4 py-3 min-w-[210px]">
                      Paper Title &amp; Year
                    </th>
                    <th className="px-4 py-3 min-w-[180px]">
                      Modalities / Inputs
                    </th>
                    <th className="px-4 py-3 min-w-[220px]">
                      Methodology / Fusion
                    </th>
                    <th className="px-4 py-3 min-w-[150px]">Dataset</th>
                    <th className="px-4 py-3 min-w-[200px]">Key Results</th>
                    <th className="px-4 py-3 min-w-[210px]">Limitations</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody
                  className={cn(
                    "divide-y divide-border text-xs sm:text-sm",
                    language === "bn" && "font-bangla"
                  )}
                >
                  {papers.map((paper) => {
                    const row = paper.analysis[language].matrixRow;
                    const isChecked = !deselectedIds.includes(paper.id);
                    const citeKey = extractBibtexCiteKey(getPaperBibtex(paper));
                    return (
                      <tr
                        key={paper.id}
                        className="hover:bg-muted/30 transition-colors align-top"
                      >
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectPaper(paper.id)}
                            aria-label={`Select ${paper.analysis.metadata.title}`}
                            className="h-4 w-4 rounded border-border accent-indigo-600 cursor-pointer mt-0.5"
                          />
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-foreground">
                          <div className="space-y-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenPaper(paper.id)}
                              className="text-left hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                            >
                              {row.paperTitleAndYear}
                            </button>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-normal text-muted-foreground">
                                \cite&#123;{citeKey}&#125;
                              </span>
                              {paper.mastered && (
                                <Badge variant="success" className="text-[10px]">
                                  <Award className="h-2.5 w-2.5" />
                                  Mastered
                                </Badge>
                              )}
                              {paper.isDemo && (
                                <Badge variant="neutral" className="text-[10px]">
                                  Demo
                                </Badge>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-foreground/90">
                          {row.modalitiesOrInputs}
                        </td>
                        <td className="px-4 py-3.5 text-foreground/90">
                          {row.methodologyOrFusion}
                        </td>
                        <td className="px-4 py-3.5 text-foreground/90">
                          {row.dataset}
                        </td>
                        <td className="px-4 py-3.5 text-emerald-700 dark:text-emerald-300 font-medium">
                          {row.keyResults}
                        </td>
                        <td className="px-4 py-3.5 text-muted-foreground">
                          {row.limitations}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => onOpenPaper(paper.id)}
                              title="Open in 3-Pass Reader"
                              className="h-7 w-7"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                            {!paper.isDemo && (
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => onDeletePaper(paper.id)}
                                title="Remove from Matrix"
                                className="h-7 w-7 text-muted-foreground hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Related Work Draft Generator */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
            <form
              onSubmit={handleGenerateRelatedWork}
              className="flex flex-col lg:flex-row lg:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <PenTool className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <h2 className="text-base font-bold text-foreground">
                    Overleaf Related Work Draft Generator
                  </h2>
                  <Badge variant="default">
                    {selectedPapers.length} selected
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Synthesizes selected papers into a thematic LaTeX{" "}
                  <code className="font-mono">\section&#123;Related Work&#125;</code>{" "}
                  matching your <code className="font-mono">.bib</code> cite keys, with a Simple Bangla walkthrough.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  value={focusTopic}
                  onChange={(e) => setFocusTopic(e.target.value)}
                  placeholder="Optional thesis focus (e.g., Multimodal IDS)"
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm text-foreground sm:w-64 focus:border-indigo-500 focus:outline-none"
                />
                <Button
                  type="submit"
                  disabled={generatingRw || selectedPapers.length === 0}
                >
                  {generatingRw ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Synthesizing...
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-4 w-4" />
                      Generate Related Work ({selectedPapers.length})
                    </>
                  )}
                </Button>
                {selectedPapers.some((p) => p.id === DEMO_PAPER_ID) &&
                  !rwDraft && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setRwError(null);
                        setRwDraft(DEMO_RELATED_WORK);
                      }}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Demo Preview
                    </Button>
                  )}
              </div>
            </form>

            {rwError && (
              <div className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100 space-y-2">
                <div className="flex items-start gap-2.5 text-xs">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">{rwError.message}</p>
                    {rwError.hint && <p className="opacity-90">{rwError.hint}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setRwError(null);
                      setRwDraft(DEMO_RELATED_WORK);
                    }}
                  >
                    Preview Sample Draft
                  </Button>
                  <Button size="sm" variant="outline" onClick={onOpenSettings}>
                    AI Settings
                  </Button>
                </div>
              </div>
            )}

            {rwDraft && (
              <div className="space-y-4 pt-2 border-t border-border">
                {/* Synthesis Themes */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {rwDraft.synthesisThemes.map((t, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "rounded-xl border border-border bg-muted/25 p-3.5 space-y-1.5",
                        language === "bn" && "font-bangla"
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-xs font-bold text-foreground">
                          {t.theme}
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {t.paperCiteKeys.map((k) => (
                            <span
                              key={k}
                              className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                            >
                              {k}
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {t.comparisonSummary}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Split: LaTeX Draft + Bangla Walkthrough */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-7 rounded-xl border border-border bg-slate-950 p-4 text-slate-100 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-300">
                        Overleaf LaTeX Draft (with matching \cite&#123;&#125; keys)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            copyWithFeedback(rwDraft.latexDraft, "rw-latex")
                          }
                          className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                        >
                          {copiedType === "rw-latex" ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-400" />
                              Copied LaTeX!
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy LaTeX
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadTextFile(
                              "related-work.tex",
                              rwDraft.latexDraft
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-500 cursor-pointer"
                        >
                          <Download className="h-3 w-3" />
                          .tex
                        </button>
                      </div>
                    </div>
                    <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-emerald-100">
                      {rwDraft.latexDraft}
                    </pre>
                  </div>

                  <div className="lg:col-span-5 space-y-3">
                    <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/25 space-y-1.5 font-bangla">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                        সহজ বাংলা ব্যাখ্যা (কেন এভাবে সাজানো হয়েছে)
                      </h3>
                      <p className="text-sm text-foreground leading-relaxed">
                        {rwDraft.banglaWalkthrough}
                      </p>
                    </div>

                    <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/25 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          Bridging Gap Sentence
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyWithFeedback(
                              rwDraft.suggestedGapTransition,
                              "rw-gap"
                            )
                          }
                          className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                        >
                          {copiedType === "rw-gap" ? "Copied!" : "Copy"}
                        </button>
                      </div>
                      <p className="text-xs sm:text-sm text-foreground italic leading-relaxed">
                        &ldquo;{rwDraft.suggestedGapTransition}&rdquo;
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
