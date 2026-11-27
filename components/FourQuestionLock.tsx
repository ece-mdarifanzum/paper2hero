"use client";

import React, { useState } from "react";
import {
  Award,
  CheckCircle2,
  Lock,
  RotateCcw,
  Save,
  X,
} from "lucide-react";
import { FourQuestionsData, LanguageMode } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface FourQuestionLockProps {
  open: boolean;
  onClose: () => void;
  paperTitle: string;
  language: LanguageMode;
  aiDraft: FourQuestionsData;
  savedAnswers: FourQuestionsData;
  mastered: boolean;
  onSaveAnswers: (answers: FourQuestionsData, markMastered: boolean) => void;
}

const QUESTION_META: Record<
  keyof FourQuestionsData,
  { en: string; bn: string; hintEn: string; hintBn: string }
> = {
  exactProblem: {
    en: "1. What exact problem do they solve?",
    bn: "১. তারা ঠিক কোন সমস্যার সমাধান করছে?",
    hintEn: "State the concrete bottleneck or gap in 1–2 crisp sentences.",
    hintBn: "মূল সমস্যাটি ১–২টি সহজ বাক্যে লিখুন।",
  },
  whyPreviousFailed: {
    en: "2. Why did previous methods fail?",
    bn: "২. আগের মেথডগুলো কেন ব্যর্থ হয়েছিল?",
    hintEn: "What assumptions or architectural flaws limited prior baselines?",
    hintBn: "আগের মডেলগুলোর সীমাবদ্ধতা বা দুর্বলতা কী ছিল?",
  },
  secretSauce: {
    en: '3. What is their "Secret Sauce" (novelty)?',
    bn: '৩. তাদের আসল "Secret Sauce" (নতুনত্ব) কী?',
    hintEn: "Pinpoint the core mechanism, loss, or insight that makes it work.",
    hintBn: "কোন মূল আইডিয়া বা আর্কিটেকচারের কারণে এই পেপারটি কাজ করে?",
  },
  limitsAndFailure: {
    en: "4. Where does this method fail / what are its limits?",
    bn: "৪. এই মেথড কোথায় ব্যর্থ হয় বা সীমাবদ্ধতা কী?",
    hintEn: "Edge cases, compute cost, dataset assumptions, or blind spots.",
    hintBn: "কোন পরিস্থিতিতে এই পদ্ধতি দুর্বল হয়ে পড়ে?",
  },
};

export function FourQuestionLock({
  open,
  onClose,
  paperTitle,
  language,
  aiDraft,
  savedAnswers,
  mastered,
  onSaveAnswers,
}: FourQuestionLockProps) {
  const [draft, setDraft] = useState<FourQuestionsData>(savedAnswers);

  if (!open) return null;

  const keys = Object.keys(QUESTION_META) as Array<keyof FourQuestionsData>;
  const filledCount = keys.filter((k) => draft[k].trim().length > 10).length;
  const allFilled = filledCount === 4;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {mastered ? (
                <Badge variant="success">
                  <Award className="h-3.5 w-3.5" />
                  Mastered
                </Badge>
              ) : (
                <Badge variant="warning">
                  <Lock className="h-3.5 w-3.5" />
                  Active 4-Question Lock
                </Badge>
              )}
              <span className="text-xs text-muted-foreground">
                {filledCount}/4 answered
              </span>
            </div>
            <h2 className="text-base font-semibold text-foreground line-clamp-1">
              {paperTitle}
            </h2>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Questions Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <p
            className={cn(
              "text-xs text-muted-foreground rounded-xl bg-muted/60 px-3.5 py-2.5",
              language === "bn" && "font-bangla"
            )}
          >
            {language === "bn"
              ? "একটি পেপার 'Mastered' হিসেবে লক করার আগে নিজের ভাষায় নিচের ৪টি মূল উত্তর যাচাই ও সম্পাদনা করুন।"
              : "Review and refine these 4 core takeaways in your own words before marking this paper as Mastered."}
          </p>

          {keys.map((key) => {
            const meta = QUESTION_META[key];
            const isComplete = draft[key].trim().length > 10;
            return (
              <div key={key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    className={cn(
                      "text-sm font-semibold text-foreground",
                      language === "bn" && "font-bangla"
                    )}
                  >
                    {language === "bn" ? meta.bn : meta.en}
                  </label>
                  {isComplete && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  )}
                </div>
                <textarea
                  rows={2}
                  value={draft[key]}
                  onChange={(e) =>
                    setDraft({ ...draft, [key]: e.target.value })
                  }
                  placeholder={language === "bn" ? meta.hintBn : meta.hintEn}
                  className={cn(
                    "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-indigo-500 focus:outline-none resize-y",
                    language === "bn" && "font-bangla"
                  )}
                />
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 px-6 py-3.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setDraft(aiDraft)}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to AI Draft
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onSaveAnswers(draft, mastered);
                onClose();
              }}
            >
              <Save className="h-3.5 w-3.5" />
              Save Notes
            </Button>
            <Button
              type="button"
              variant={mastered ? "secondary" : "success"}
              disabled={!allFilled}
              onClick={() => {
                onSaveAnswers(draft, !mastered);
                onClose();
              }}
              title={
                allFilled
                  ? "Toggle Mastered status"
                  : "Complete all 4 answers to unlock Mastered status"
              }
            >
              <Award className="h-4 w-4" />
              {mastered ? "Unmark Mastered" : "Mark Paper Mastered"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
