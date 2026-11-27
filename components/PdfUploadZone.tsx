"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  Code2,
  Copy,
  FileText,
  Link2,
  Loader2,
  Settings2,
  Sparkles,
  Table2,
  UploadCloud,
} from "lucide-react";
import { AIConfig, SavedPaper } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

export interface AnalysisErrorState {
  message: string;
  code?: string;
  hint?: string;
  bibtex?: string;
}

interface PdfUploadZoneProps {
  aiConfig: AIConfig;
  isAnalyzing: boolean;
  error: AnalysisErrorState | null;
  savedPapers: SavedPaper[];
  lmStudioModels?: string[];
  onSwitchToLmStudio?: (model: string) => void;
  onUploadFile: (file: File) => void;
  onImportIdentifier: (identifier: string) => void;
  onCancelAnalysis: () => void;
  onTryDemo: () => void;
  onOpenSettings: () => void;
  onSelectSavedPaper: (paperId: string) => void;
}

export function PdfUploadZone({
  aiConfig,
  isAnalyzing,
  error,
  savedPapers,
  lmStudioModels = [],
  onSwitchToLmStudio,
  onUploadFile,
  onImportIdentifier,
  onCancelAnalysis,
  onTryDemo,
  onOpenSettings,
  onSelectSavedPaper,
}: PdfUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedErrBib, setCopiedErrBib] = useState(false);
  const [identifierInput, setIdentifierInput] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!isAnalyzing) {
      const reset = setTimeout(() => setElapsedSec(0), 0);
      return () => clearTimeout(reset);
    }
    const interval = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onUploadFile(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUploadFile(file);
  };

  const copyOllamaCmd = () => {
    navigator.clipboard.writeText("ollama pull qwen3:8b");
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      {/* Hero Banner */}
      <div className="text-center space-y-3 mb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" />
          100% Free Local AI (Ollama) + Optional Cloud BYOK • সহজ বাংলা ও Academic English
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
          Turn Any Research Paper Into{" "}
          <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
            Clear Mastery
          </span>
        </h1>
        <p className="mx-auto max-w-2xl text-sm sm:text-base text-muted-foreground font-bangla">
          যেকোনো কঠিন STEM রিসার্চ পেপার আপলোড করুন—Paper2Hero সেটিকে সহজ বাংলা ও Academic English-এ{" "}
          <strong className="text-foreground">3-Pass Reading Guide</strong>,{" "}
          <strong className="text-foreground">4-Question Lock</strong>,{" "}
          <strong className="text-foreground">LaTeX Matrix</strong> এবং{" "}
          <strong className="text-foreground">GitHub Code Mapping</strong>-এ রূপান্তর করবে।
        </p>
      </div>

      {/* Main Upload + Demo Card */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "relative rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition-all bg-card shadow-sm",
          dragging
            ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30 scale-[1.01]"
            : "border-border hover:border-indigo-400/70"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          className="hidden"
        />

        {isAnalyzing ? (
          <div className="py-6 space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
              <Loader2 className="h-7 w-7 animate-spin" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-foreground">
                Analyzing Your Paper with {aiConfig.provider === "ollama" ? `Local ${aiConfig.model}` : aiConfig.model}...
              </h3>
              <p className="text-sm text-muted-foreground">
                Extracting key academic sections and generating Bangla + English 3-Pass notes... ({elapsedSec}s elapsed)
              </p>
              <p className="text-xs text-muted-foreground/80">
                Local GPU/CPU models typically finish in 45–95 seconds.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Button size="sm" variant="outline" onClick={onCancelAnalysis}>
                Cancel Analysis
              </Button>
              <Button size="sm" variant="secondary" onClick={onTryDemo}>
                <Sparkles className="h-3.5 w-3.5" />
                Try Demo Paper Instead
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
              <UploadCloud className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-foreground">
                Drop your research paper PDF here
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Max 25 MB • Smart section extraction prioritizes Abstract, Intro, Methodology, Experiments &amp; Conclusion
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Button
                size="lg"
                onClick={() => inputRef.current?.click()}
              >
                <FileText className="h-4 w-4" />
                Choose PDF File
              </Button>
              <Button
                size="lg"
                variant="secondary"
                onClick={onTryDemo}
                className="border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200"
              >
                <Sparkles className="h-4 w-4" />
                Try Demo Paper (No Setup Needed)
              </Button>
            </div>

            <div className="pt-2 text-xs text-muted-foreground space-y-2">
              <div>
                Active Engine:{" "}
                <span className="font-mono font-medium text-foreground">
                  {aiConfig.provider === "ollama"
                    ? `Ollama (${aiConfig.model})`
                    : `${aiConfig.provider} (${aiConfig.model})`}
                </span>
              </div>
              {aiConfig.provider === "ollama" &&
                lmStudioModels.length > 0 &&
                onSwitchToLmStudio && (
                  <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                    <span>LM Studio detected locally!</span>
                    <button
                      type="button"
                      onClick={() => onSwitchToLmStudio(lmStudioModels[0])}
                      className="font-semibold underline hover:no-underline cursor-pointer"
                    >
                      Switch to {lmStudioModels[0]} (Free Local AI)
                    </button>
                  </div>
                )}
            </div>
          </div>
        )}
      </div>

      {/* arXiv / DOI / Direct PDF URL Importer */}
      {!isAnalyzing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (identifierInput.trim()) {
              onImportIdentifier(identifierInput.trim());
            }
          }}
          className="mt-4 rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-sm font-semibold text-foreground">
                Import directly by arXiv ID, DOI, or PDF URL
              </span>
            </div>
            <Badge variant="default" className="text-[11px]">
              Auto BibTeX + PDF Fetch
            </Badge>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={identifierInput}
              onChange={(e) => setIdentifierInput(e.target.value)}
              placeholder="e.g. 1706.03762, https://arxiv.org/abs/2305.10601, or 10.48550/arXiv.2010.11929"
              className="flex-1 rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground font-mono focus:border-indigo-500 focus:outline-none"
            />
            <Button type="submit" disabled={!identifierInput.trim()}>
              <Link2 className="h-4 w-4" />
              Fetch &amp; Analyze
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <span>Quick examples:</span>
            {[
              { label: "arXiv:1706.03762 (Transformer)", val: "1706.03762" },
              { label: "arXiv:2305.10601 (ToT)", val: "2305.10601" },
              { label: "DOI: ViT (arXiv)", val: "10.48550/arXiv.2010.11929" },
            ].map((ex) => (
              <button
                key={ex.val}
                type="button"
                onClick={() => setIdentifierInput(ex.val)}
                className="rounded-md border border-border bg-muted/50 px-2 py-0.5 font-mono text-foreground hover:border-indigo-400 cursor-pointer"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </form>
      )}

      {/* Friendly Error Recovery Panel */}
      {error && (
        <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50/90 p-5 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100 space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="space-y-1 flex-1">
              <h3 className="text-sm font-semibold">{error.message}</h3>
              {error.hint && (
                <p className="text-xs opacity-90">{error.hint}</p>
              )}
            </div>
          </div>

          {(error.code === "OLLAMA_OFFLINE" || error.code === "MODEL_NOT_FOUND") && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-2.5 text-slate-100">
              <div className="flex items-center gap-2 font-mono text-xs overflow-x-auto">
                <span className="text-emerald-400">$</span>
                <code>ollama pull qwen3:8b</code>
              </div>
              <button
                type="button"
                onClick={copyOllamaCmd}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer self-end sm:self-auto"
              >
                {copiedCmd ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Command
                  </>
                )}
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {error.bibtex && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  navigator.clipboard.writeText(error.bibtex!);
                  setCopiedErrBib(true);
                  setTimeout(() => setCopiedErrBib(false), 1800);
                }}
              >
                {copiedErrBib ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedErrBib ? "Copied BibTeX!" : "Copy Fetched BibTeX"}
              </Button>
            )}
            {aiConfig.provider === "ollama" &&
              lmStudioModels.length > 0 &&
              onSwitchToLmStudio && (
                <Button
                  size="sm"
                  variant="success"
                  onClick={() => onSwitchToLmStudio(lmStudioModels[0])}
                >
                  Use Local LM Studio ({lmStudioModels[0]})
                </Button>
              )}
            <Button size="sm" onClick={onTryDemo}>
              <Sparkles className="h-3.5 w-3.5" />
              Switch to Demo Mode
            </Button>
            <Button size="sm" variant="outline" onClick={onOpenSettings}>
              <Settings2 className="h-3.5 w-3.5" />
              Add Cloud API Key (Gemini / Groq)
            </Button>
          </div>
        </div>
      )}

      {/* Saved Papers Quick Resume */}
      {savedPapers.length > 0 && (
        <div className="mt-8 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Recent Papers in Your Library ({savedPapers.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {savedPapers.map((p) => (
              <button
                key={p.id}
                onClick={() => onSelectSavedPaper(p.id)}
                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-4 text-left hover:border-indigo-400 transition-colors cursor-pointer"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground truncate">
                      {p.analysis.metadata.title}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {p.analysis.metadata.authors} • {p.analysis.metadata.year}
                  </p>
                </div>
                <Badge variant={p.mastered ? "success" : "neutral"} className="shrink-0">
                  {p.mastered ? "Mastered" : "In Progress"}
                </Badge>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Feature Highlights */}
      <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
            <BookOpen className="h-4 w-4" />
            <span className="text-sm font-semibold text-foreground">
              3-Pass Guided Reader
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            5-Min Triage, Input→Process→Output analogies with a 5-term Bangla glossary, and Devil&apos;s Advocate research gaps.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <Table2 className="h-4 w-4" />
            <span className="text-sm font-semibold text-foreground">
              Auto Literature Matrix
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Every analyzed paper auto-populates your comparison table with 1-click Overleaf LaTeX, Markdown, and CSV export.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400">
            <Code2 className="h-4 w-4" />
            <span className="text-sm font-semibold text-foreground">
              Paper + GitHub Code Map
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Paste any public GitHub repo to map equations directly to PyTorch/Python model blocks in simple Bangla or English.
          </p>
        </div>
      </div>
    </div>
  );
}
