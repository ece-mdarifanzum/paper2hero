"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Compass,
  Database,
  Flame,
  HelpCircle,
  Languages,
  Layers,
  Lightbulb,
  Lock,
  Quote,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { getPaperBibtex } from "@/lib/bibtex";
import { LanguageMode, SavedPaper } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface GuidedReaderPaneProps {
  paper: SavedPaper;
  allPapers: SavedPaper[];
  language: LanguageMode;
  onChangeLanguage: (lang: LanguageMode) => void;
  onSelectPaper: (id: string) => void;
  onDeletePaper: (id: string) => void;
  onOpenFourQuestions: () => void;
  onGoToCodeMapper: () => void;
}

type PassTab = "pass1" | "pass2" | "pass3";

export function GuidedReaderPane({
  paper,
  allPapers,
  language,
  onChangeLanguage,
  onSelectPaper,
  onDeletePaper,
  onOpenFourQuestions,
  onGoToCodeMapper,
}: GuidedReaderPaneProps) {
  const [activePass, setActivePass] = useState<PassTab>("pass1");
  const [copiedBib, setCopiedBib] = useState(false);
  const localized = paper.analysis[language];
  const isBangla = language === "bn";

  const handleCopyBibtex = () => {
    navigator.clipboard.writeText(getPaperBibtex(paper));
    setCopiedBib(true);
    setTimeout(() => setCopiedBib(false), 1800);
  };

  const verdictBadge = () => {
    const verdict = localized.pass1.relevanceVerdict;
    if (verdict === "Keep") {
      return (
        <Badge variant="success" className="text-xs px-3 py-1">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Keep — High Value
        </Badge>
      );
    }
    if (verdict === "Skip") {
      return (
        <Badge variant="danger" className="text-xs px-3 py-1">
          <AlertCircle className="h-3.5 w-3.5" />
          Skip — Low Relevance
        </Badge>
      );
    }
    return (
      <Badge variant="warning" className="text-xs px-3 py-1">
        Maybe — Skim Further
      </Badge>
    );
  };

  const stageColor = (stage: "Input" | "Processing" | "Output") => {
    if (stage === "Input") {
      return "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300";
    }
    if (stage === "Processing") {
      return "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300";
    }
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300";
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
      {/* Paper Header + Controls */}
      <div className="border-b border-border bg-muted/25 px-5 py-4 space-y-3">
        {/* Paper Switcher & Meta Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {allPapers.length > 1 ? (
              <select
                value={paper.id}
                onChange={(e) => onSelectPaper(e.target.value)}
                className="max-w-[260px] sm:max-w-sm rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground focus:border-indigo-500 focus:outline-none truncate"
              >
                {allPapers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.isDemo ? "[Demo] " : ""}
                    {p.analysis.metadata.title}
                  </option>
                ))}
              </select>
            ) : (
              <Badge variant="neutral">
                {paper.isDemo ? "Demo Paper" : paper.modelUsed}
              </Badge>
            )}

            {paper.mastered ? (
              <Badge variant="success">
                <Award className="h-3 w-3" />
                Mastered
              </Badge>
            ) : (
              <Badge variant="neutral">3-Pass Active</Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Language Toggle */}
            <div className="inline-flex items-center rounded-xl border border-border bg-card p-0.5 shadow-2xs">
              <button
                type="button"
                onClick={() => onChangeLanguage("bn")}
                className={cn(
                  "flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer font-bangla",
                  language === "bn"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Languages className="h-3.5 w-3.5" />
                সহজ বাংলা
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage("en")}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer",
                  language === "en"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Academic EN
              </button>
            </div>

            {!paper.isDemo && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onDeletePaper(paper.id)}
                title="Remove paper from library"
                className="h-8 w-8 text-muted-foreground hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Title & Authors */}
        <div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-foreground leading-snug">
            {paper.analysis.metadata.title}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {paper.analysis.metadata.authors} • {paper.analysis.metadata.year} •{" "}
            {paper.analysis.metadata.venue}
          </p>
        </div>

        {/* 3-Pass Tabs + Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1 rounded-xl border border-border bg-muted/60 p-1">
            <button
              type="button"
              onClick={() => setActivePass("pass1")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                activePass === "pass1"
                  ? "bg-card text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Pass 1: Triage
            </button>
            <button
              type="button"
              onClick={() => setActivePass("pass2")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                activePass === "pass2"
                  ? "bg-card text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Pass 2: Concepts
            </button>
            <button
              type="button"
              onClick={() => setActivePass("pass3")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                activePass === "pass3"
                  ? "bg-card text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Pass 3: Critique &amp; Gaps
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyBibtex}
              title="Copy Overleaf-ready BibTeX citation"
            >
              {copiedBib ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Quote className="h-3.5 w-3.5" />
              )}
              {copiedBib ? "Copied .bib!" : "Copy BibTeX"}
            </Button>
            <Button
              size="sm"
              variant={paper.mastered ? "success" : "default"}
              onClick={onOpenFourQuestions}
            >
              {paper.mastered ? (
                <>
                  <Award className="h-3.5 w-3.5" />
                  Mastered (View 4Q)
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  4-Question Lock
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Scrollable Pass Content */}
      <div
        className={cn(
          "flex-1 overflow-y-auto p-5 space-y-5",
          isBangla && "font-bangla"
        )}
      >
        {/* PASS 1 */}
        {activePass === "pass1" && (
          <div className="space-y-5">
            {/* Keep / Skip Relevance Card */}
            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {isBangla ? "৫-মিনিট ট্রায়াজ সিদ্ধান্ত" : "5-Minute Triage Verdict"}
                </span>
                {verdictBadge()}
              </div>
              <p className="text-sm text-foreground">
                {localized.pass1.relevanceReason}
              </p>
            </div>

            {/* TL;DR */}
            <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                {isBangla ? "এক নজরে মূল কথা (TL;DR)" : "TL;DR Summary"}
              </div>
              <p className="text-sm text-foreground leading-relaxed">
                {localized.pass1.tldr}
              </p>
            </div>

            {/* Problem Statement */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Compass className="h-3.5 w-3.5 text-rose-500" />
                {isBangla ? "মূল সমস্যা (Problem Statement)" : "Problem Statement"}
              </div>
              <p className="text-sm text-foreground leading-relaxed">
                {localized.pass1.problemStatement}
              </p>
            </div>

            {/* Key Contributions */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {isBangla ? "প্রধান অবদানসমূহ (Key Contributions)" : "Key Contributions"}
              </h3>
              <div className="space-y-2">
                {localized.pass1.keyContributions.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 rounded-xl border border-border bg-muted/20 p-3.5"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <p className="text-sm text-foreground leading-relaxed">{item}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setActivePass("pass2")}
              >
                {isBangla ? "Pass 2: পদ্ধতি ও উদাহরণ দেখুন" : "Continue to Pass 2: Core Concepts"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* PASS 2 */}
        {activePass === "pass2" && (
          <div className="space-y-6">
            {/* Overview */}
            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Layers className="h-3.5 w-3.5 text-indigo-500" />
                {isBangla ? "পদ্ধতির সারসংক্ষেপ (Methodology)" : "Methodology Overview"}
              </div>
              <p className="text-sm text-foreground leading-relaxed">
                {localized.pass2.methodologyOverview}
              </p>
            </div>

            {/* Step-by-Step Pipeline with Real-Life Analogies */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {isBangla
                    ? "ধাপে ধাপে কাজ করার পদ্ধতি (Input → Processing → Output)"
                    : "Step-by-Step Pipeline (Input → Processing → Output)"}
                </h3>
                <button
                  type="button"
                  onClick={onGoToCodeMapper}
                  className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                >
                  Map to GitHub Code →
                </button>
              </div>

              <div className="space-y-3">
                {localized.pass2.pipelineSteps.map((step, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-border bg-card p-4 space-y-2.5 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide",
                          stageColor(step.stage)
                        )}
                      >
                        {step.stage}
                      </span>
                      <h4 className="text-sm font-semibold text-foreground">
                        {step.title}
                      </h4>
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">
                      {step.explanation}
                    </p>
                    <div className="flex items-start gap-2 rounded-lg bg-amber-50/70 px-3 py-2 text-xs text-amber-950 dark:bg-amber-950/30 dark:text-amber-200 border border-amber-200/70 dark:border-amber-900/50">
                      <Lightbulb className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                      <span>
                        <strong>{isBangla ? "বাস্তব উদাহরণ:" : "Real-life Analogy:"}</strong>{" "}
                        {step.analogy}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Dataset & Metrics + Key Results */}
            <div className="grid grid-cols-1 gap-4">
              <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Database className="h-3.5 w-3.5 text-emerald-500" />
                  {isBangla ? "ডেটাসেট ও মূল্যায়ন মেট্রিক্স" : "Datasets & Evaluation Metrics"}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {localized.pass2.datasetAndMetrics.datasets.map((d, i) => (
                    <Badge key={i} variant="default">
                      {d}
                    </Badge>
                  ))}
                  {localized.pass2.datasetAndMetrics.metrics.map((m, i) => (
                    <Badge key={i} variant="neutral">
                      {m}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {localized.pass2.datasetAndMetrics.setupSummary}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {isBangla ? "মূল ফলাফল (Key Results)" : "Key Quantitative Results"}
                </h4>
                <ul className="space-y-1.5">
                  {localized.pass2.keyResults.map((res, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-sm text-foreground"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-1" />
                      <span>{res}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 5-Term Glossary */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <BookOpenCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {isBangla
                    ? "৫টি কঠিন শব্দের সহজ বাংলা গ্লসারি"
                    : "5-Term Technical Glossary"}
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {localized.pass2.glossary.map((g, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {idx + 1}. {g.term}
                      </span>
                      <span className="rounded-md bg-card border border-border px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                        {g.englishTerm}
                      </span>
                    </div>
                    <p className="text-sm text-foreground">
                      {g.simpleExplanation}
                    </p>
                    <p className="text-xs text-muted-foreground italic">
                      {isBangla ? "উদাহরণ: " : "Analogy: "}
                      {g.analogy}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PASS 3 */}
        {activePass === "pass3" && (
          <div className="space-y-6">
            {/* Author-stated Limitations */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <ShieldAlert className="h-4 w-4 text-amber-500" />
                {isBangla
                  ? "লেখকদের উল্লেখিত সীমাবদ্ধতা (Author-Stated Limitations)"
                  : "Author-Stated Limitations"}
              </div>
              <ul className="space-y-2">
                {localized.pass3.authorLimitations.map((lim, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-sm text-foreground"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                    <span>{lim}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Devil's Advocate Critique Questions */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <HelpCircle className="h-4 w-4 text-rose-500" />
                {isBangla
                  ? '"Devil\'s Advocate" সমালোচনামূলক প্রশ্ন'
                  : '"Devil\'s Advocate" Critique Questions'}
              </div>
              <div className="space-y-2.5">
                {localized.pass3.devilsAdvocateQuestions.map((q, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-rose-200/70 bg-rose-50/40 p-4 dark:border-rose-900/50 dark:bg-rose-950/20 space-y-1.5"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      Q{i + 1}: {q.question}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <strong className="text-foreground">
                        {isBangla ? "কেন গুরুত্বপূর্ণ:" : "Why it matters:"}
                      </strong>{" "}
                      {q.whyItMatters}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 3 Concrete Research Gaps */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Flame className="h-4 w-4 text-indigo-500" />
                {isBangla
                  ? "ভবিষ্যৎ গবেষণার ৩টি সুনির্দিষ্ট সুযোগ (Research Gaps)"
                  : "3 Concrete Research Gaps for Future Work"}
              </div>
              <div className="space-y-3">
                {localized.pass3.researchGaps.map((gap, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-indigo-200/80 bg-indigo-50/30 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20 space-y-1.5"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="default">Gap #{i + 1}</Badge>
                      <h4 className="text-sm font-bold text-foreground">
                        {gap.title}
                      </h4>
                    </div>
                    <p className="text-sm text-foreground">{gap.description}</p>
                    <p className="text-xs text-indigo-800 dark:text-indigo-300 bg-indigo-100/70 dark:bg-indigo-950/60 rounded-lg px-3 py-2">
                      <strong>
                        {isBangla ? "প্রস্তাবিত পরবর্তী ধাপ:" : "Concrete Next Step:"}
                      </strong>{" "}
                      {gap.concreteNextStep}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Callout to Complete 4-Question Lock */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-foreground">
                  {isBangla
                    ? "পেপারটি কি পুরোপুরি বুঝেছেন?"
                    : "Ready to lock in your understanding?"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {isBangla
                    ? "৪টি প্রশ্নের উত্তর যাচাই করে পেপারটি Mastered হিসেবে সংরক্ষণ করুন।"
                    : "Verify the 4-Question Lock before marking this paper Mastered."}
                </p>
              </div>
              <Button size="sm" variant="success" onClick={onOpenFourQuestions}>
                <Award className="h-4 w-4" />
                {paper.mastered ? "Review 4-Question Lock" : "Complete 4-Question Lock"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
