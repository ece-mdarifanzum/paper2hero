"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  FileCode,
  GitBranch,
  Languages,
  Layers,
  Loader2,
  Sparkles,
} from "lucide-react";
import { DEMO_CODE_MAPPINGS, DEMO_REPO_URL } from "@/lib/demo-data";
import {
  AIConfig,
  CodeMappingResponse,
  LanguageMode,
  SavedPaper,
} from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface CodeMapperPaneProps {
  paper: SavedPaper | null;
  aiConfig: AIConfig;
  language: LanguageMode;
  onChangeLanguage: (lang: LanguageMode) => void;
  onSaveCodeMapping: (
    paperId: string,
    repoUrl: string,
    language: LanguageMode,
    data: CodeMappingResponse
  ) => void;
  onTryDemo: () => void;
  onOpenSettings: () => void;
}

const EXAMPLE_REPOS = [
  "https://github.com/pytorch/examples",
  "https://github.com/facebookresearch/mae",
  "https://github.com/lucidrains/vit-pytorch",
];

export function CodeMapperPane({
  paper,
  aiConfig,
  language,
  onChangeLanguage,
  onSaveCodeMapping,
  onTryDemo,
  onOpenSettings,
}: CodeMapperPaneProps) {
  const [repoUrl, setRepoUrl] = useState(
    paper?.codeMappings?.repoUrl || (paper?.isDemo ? DEMO_REPO_URL : "")
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; hint?: string } | null>(
    null
  );
  const [filesAnalyzed, setFilesAnalyzed] = useState<string[]>(
    paper?.isDemo
      ? ["models/umtf_net.py", "models/temporal_fusion.py", "losses/evidential_loss.py"]
      : []
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!paper) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center space-y-4">
          <Code2 className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">
              Select or Analyze a Paper First
            </h2>
            <p className="text-sm text-muted-foreground">
              Load the Demo Paper or upload a PDF so Paper2Hero can use its methodology context to map GitHub code blocks to paper equations.
            </p>
          </div>
          <Button onClick={onTryDemo}>
            <Sparkles className="h-4 w-4" />
            Try Demo Paper
          </Button>
        </div>
      </div>
    );
  }

  const localized = paper.analysis[language];
  const isBangla = language === "bn";

  // If demo paper and repo URL is still the demo repo URL, switch demo mappings automatically with language
  const activeMappings: CodeMappingResponse | null =
    paper.isDemo && (repoUrl === DEMO_REPO_URL || !repoUrl)
      ? DEMO_CODE_MAPPINGS[language]
      : paper.codeMappings?.data ?? null;

  const methodologyContext = [
    `Title: ${paper.analysis.metadata.title}`,
    `Overview: ${localized.pass2.methodologyOverview}`,
    ...localized.pass2.pipelineSteps.map(
      (s) => `${s.stage} - ${s.title}: ${s.explanation}`
    ),
  ].join("\n");

  const handleMapRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUrl = repoUrl.trim();
    if (!targetUrl) return;

    if (paper.isDemo && targetUrl === DEMO_REPO_URL) {
      setError(null);
      setFilesAnalyzed([
        "models/umtf_net.py",
        "models/temporal_fusion.py",
        "losses/evidential_loss.py",
      ]);
      onSaveCodeMapping(
        paper.id,
        DEMO_REPO_URL,
        language,
        DEMO_CODE_MAPPINGS[language]
      );
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/map-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoUrl: targetUrl,
          methodologyContext,
          language,
          aiConfig,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError({
          message: data.error || "Failed to map repository code.",
          hint: data.hint,
        });
        return;
      }

      setFilesAnalyzed(data.repo?.filesAnalyzed ?? []);
      onSaveCodeMapping(paper.id, targetUrl, language, data.mappings);
    } catch (err) {
      setError({
        message:
          err instanceof Error ? err.message : "Network error while mapping code.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopySnippet = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Pane: Paper Methodology Reference */}
        <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-4 lg:sticky lg:top-20">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <Badge variant="default">Paper Methodology Context</Badge>
              <h2 className="text-base font-bold text-foreground leading-snug">
                {paper.analysis.metadata.title}
              </h2>
            </div>

            <div className="inline-flex items-center rounded-xl border border-border bg-muted/50 p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onChangeLanguage("bn")}
                className={cn(
                  "flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer font-bangla",
                  language === "bn"
                    ? "bg-indigo-600 text-white"
                    : "text-muted-foreground"
                )}
              >
                <Languages className="h-3 w-3" />
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage("en")}
                className={cn(
                  "rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer",
                  language === "en"
                    ? "bg-indigo-600 text-white"
                    : "text-muted-foreground"
                )}
              >
                EN
              </button>
            </div>
          </div>

          <div
            className={cn(
              "rounded-xl border border-border bg-muted/30 p-3.5 space-y-1.5",
              isBangla && "font-bangla"
            )}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Layers className="h-3.5 w-3.5 text-indigo-500" />
              {isBangla ? "মূল আর্কিটেকচার" : "Architecture Summary"}
            </div>
            <p className="text-xs sm:text-sm text-foreground leading-relaxed">
              {localized.pass2.methodologyOverview}
            </p>
          </div>

          <div className={cn("space-y-2.5", isBangla && "font-bangla")}>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {isBangla ? "ম্যাপ করার মূল ধাপসমূহ" : "Pipeline Stages to Map"}
            </h3>
            {localized.pass2.pipelineSteps.map((step, i) => (
              <div
                key={i}
                className="rounded-xl border border-border bg-background p-3 space-y-1"
              >
                <div className="flex items-center gap-2">
                  <Badge variant="neutral" className="text-[10px]">
                    {step.stage}
                  </Badge>
                  <span className="text-xs font-semibold text-foreground">
                    {step.title}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {step.explanation}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Pane: GitHub URL Input + Equation-to-Code Mappings */}
        <div className="lg:col-span-7 space-y-4">
          {/* Repo URL Form */}
          <form
            onSubmit={handleMapRepo}
            className="rounded-2xl border border-border bg-card p-5 space-y-3 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-sm font-bold text-foreground">
                  GitHub Repository Code Mapper
                </h2>
              </div>
              <span className="text-[11px] text-muted-foreground">
                Fetches <code className="font-mono">.py</code> model files via GitHub REST API
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/owner/repository"
                required
                className="flex-1 rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground font-mono focus:border-indigo-500 focus:outline-none"
              />
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Mapping Code...
                  </>
                ) : (
                  <>
                    <Code2 className="h-4 w-4" />
                    Map Equations to Code
                  </>
                )}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
              <span>Try public repos:</span>
              {EXAMPLE_REPOS.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setRepoUrl(url)}
                  className="rounded-md border border-border bg-muted/50 px-2 py-0.5 font-mono hover:border-indigo-400 text-foreground cursor-pointer"
                >
                  {url.replace("https://github.com/", "")}
                </button>
              ))}
            </div>

            {filesAnalyzed.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] text-muted-foreground">
                  Inspected files:
                </span>
                {filesAnalyzed.map((f) => (
                  <Badge key={f} variant="neutral" className="font-mono text-[10px]">
                    <FileCode className="h-3 w-3" />
                    {f}
                  </Badge>
                ))}
              </div>
            )}
          </form>

          {/* Error State */}
          {error && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100 space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <p className="font-semibold">{error.message}</p>
                  {error.hint && <p className="opacity-90">{error.hint}</p>}
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={onOpenSettings}>
                Check AI Settings
              </Button>
            </div>
          )}

          {/* Mapping Cards */}
          {activeMappings ? (
            <div className={cn("space-y-4", isBangla && "font-bangla")}>
              <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                <p className="text-sm text-foreground leading-relaxed">
                  {activeMappings.repoSummary}
                </p>
              </div>

              {activeMappings.mappings.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs"
                >
                  <div className="border-b border-border bg-muted/30 px-4 py-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-foreground">
                        {item.paperConcept}
                      </h3>
                      <Badge variant="neutral" className="font-mono text-[11px]">
                        {item.filePath} • {item.lineHint}
                      </Badge>
                    </div>
                    <div className="inline-flex items-center rounded-md bg-indigo-50 px-2.5 py-1 font-mono text-xs text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200">
                      {item.equationOrFormula}
                    </div>
                  </div>

                  {/* Code Snippet */}
                  <div className="relative bg-slate-950 text-slate-100 p-4">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2 font-mono">
                      <span>{item.symbolName}</span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopySnippet(item.id, item.codeSnippet)
                        }
                        className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-emerald-200">
                      <code>{item.codeSnippet}</code>
                    </pre>
                  </div>

                  {/* Explanation */}
                  <div className="p-4 text-sm text-foreground leading-relaxed">
                    {item.explanation}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center space-y-2">
              <Code2 className="mx-auto h-8 w-8 text-muted-foreground/60" />
              <p className="text-sm font-semibold text-foreground">
                Paste a public GitHub repository URL above
              </p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Paper2Hero inspects Python model files (<code className="font-mono">model.py</code>, <code className="font-mono">net.py</code>, etc.) and maps the paper&apos;s equations directly to exact code blocks.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
