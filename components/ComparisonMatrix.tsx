"use client";

import React, { useState } from "react";
import {
  Award,
  BookMarked,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Languages,
  Sparkles,
  Table2,
  Trash2,
} from "lucide-react";
import { downloadTextFile, generateAllBibtex } from "@/lib/bibtex";
import {
  downloadCsvFile,
  generateCsvContent,
  generateLatexTable,
  generateMarkdownTable,
} from "@/lib/export-utils";
import { LanguageMode, SavedPaper } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface ComparisonMatrixProps {
  papers: SavedPaper[];
  language: LanguageMode;
  onChangeLanguage: (lang: LanguageMode) => void;
  onOpenPaper: (id: string) => void;
  onDeletePaper: (id: string) => void;
  onTryDemo: () => void;
}

export function ComparisonMatrix({
  papers,
  language,
  onChangeLanguage,
  onOpenPaper,
  onDeletePaper,
  onTryDemo,
}: ComparisonMatrixProps) {
  const [copiedType, setCopiedType] = useState<"latex" | "markdown" | null>(
    null
  );
  const [showLatexPreview, setShowLatexPreview] = useState(false);

  const latexCode = papers.length > 0 ? generateLatexTable(papers, language) : "";

  const handleCopyLatex = () => {
    if (!papers.length) return;
    navigator.clipboard.writeText(latexCode);
    setCopiedType("latex");
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleCopyMarkdown = () => {
    if (!papers.length) return;
    navigator.clipboard.writeText(generateMarkdownTable(papers, language));
    setCopiedType("markdown");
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
            Automatically populated from every paper you analyze. Export directly to Overleaf LaTeX, Markdown, or CSV.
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
            onClick={handleCopyLatex}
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
            onClick={handleCopyMarkdown}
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
              onClick={handleCopyLatex}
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
        <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 min-w-[210px]">Paper Title &amp; Year</th>
                  <th className="px-4 py-3 min-w-[180px]">Modalities / Inputs</th>
                  <th className="px-4 py-3 min-w-[220px]">Methodology / Fusion</th>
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
                  return (
                    <tr
                      key={paper.id}
                      className="hover:bg-muted/30 transition-colors align-top"
                    >
                      <td className="px-4 py-3.5 font-semibold text-foreground">
                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenPaper(paper.id)}
                            className="text-left hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                          >
                            {row.paperTitleAndYear}
                          </button>
                          <div className="flex items-center gap-1.5">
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
      )}
    </div>
  );
}
