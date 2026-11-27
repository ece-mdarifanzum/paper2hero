"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { AIConfig, AIProviderType } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { OllamaStatus } from "./Navbar";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface AISettingsModalProps {
  open: boolean;
  onClose: () => void;
  config: AIConfig;
  onSave: (newConfig: AIConfig) => void;
  ollamaStatus: OllamaStatus;
  lmStudioModels?: string[];
  onRefreshOllama: (baseUrl: string) => Promise<void>;
}

const RECOMMENDED_OLLAMA_MODELS = [
  "qwen3:8b",
  "qwen3.5:4b",
  "gemma4:12b",
  "llama3.1:8b",
];

const GEMINI_MODELS = [
  { id: "gemini-2.5-flash", label: "gemini-2.5-flash (Fast & Recommended)" },
  { id: "gemini-2.5-pro", label: "gemini-2.5-pro (Deep Reasoning)" },
  { id: "gemini-2.0-flash", label: "gemini-2.0-flash" },
];

const OPENAI_COMPATIBLE_PRESETS = [
  {
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "llama-3.3-70b-versatile",
  },
  {
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "google/gemini-2.5-flash",
  },
  {
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
  {
    label: "LM Studio (Local)",
    baseUrl: "http://localhost:1234/v1",
    model: "local-model",
  },
];

export function AISettingsModal({
  open,
  onClose,
  config,
  onSave,
  ollamaStatus,
  lmStudioModels = [],
  onRefreshOllama,
}: AISettingsModalProps) {
  const [draft, setDraft] = useState<AIConfig>(config);
  const [showKey, setShowKey] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  if (!open) return null;

  const switchProvider = (provider: AIProviderType) => {
    if (provider === "ollama") {
      const detected = ollamaStatus.models[0]?.name;
      setDraft({
        provider: "ollama",
        baseUrl:
          draft.provider === "ollama" && draft.baseUrl
            ? draft.baseUrl
            : "http://localhost:11434",
        apiKey: "",
        model: detected || "qwen3:8b",
      });
    } else if (provider === "gemini") {
      setDraft({
        provider: "gemini",
        baseUrl: "",
        apiKey: config.provider === "gemini" ? config.apiKey : draft.apiKey,
        model:
          config.provider === "gemini" && config.model
            ? config.model
            : "gemini-2.5-flash",
      });
    } else {
      setDraft({
        provider: "openai-compatible",
        baseUrl:
          config.provider === "openai-compatible" && config.baseUrl
            ? config.baseUrl
            : "https://api.groq.com/openai/v1",
        apiKey:
          config.provider === "openai-compatible"
            ? config.apiKey
            : draft.apiKey,
        model:
          config.provider === "openai-compatible" && config.model
            ? config.model
            : "llama-3.3-70b-versatile",
      });
    }
  };

  const handleCopyCommand = () => {
    navigator.clipboard.writeText(`ollama pull ${draft.model || "qwen3:8b"}`);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  const modelOptions = Array.from(
    new Set([
      ...ollamaStatus.models.map((m) => m.name),
      ...RECOMMENDED_OLLAMA_MODELS,
      draft.model,
    ])
  ).filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-xl rounded-2xl border border-border bg-card shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                AI Provider Settings
              </h2>
              <p className="text-xs text-muted-foreground">
                Free Local AI by default, or Bring Your Own Cloud API Key
              </p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {/* Provider Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => switchProvider("ollama")}
              className={cn(
                "flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer",
                draft.provider === "ollama"
                  ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500 dark:bg-indigo-950/40"
                  : "border-border hover:bg-muted/60"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <Server className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <Badge variant="success" className="text-[10px] px-1.5 py-0">
                  Free
                </Badge>
              </div>
              <span className="mt-2 text-xs font-semibold text-foreground">
                Local AI (Ollama)
              </span>
              <span className="text-[11px] text-muted-foreground">
                100% private & free
              </span>
            </button>

            <button
              type="button"
              onClick={() => switchProvider("gemini")}
              className={cn(
                "flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer",
                draft.provider === "gemini"
                  ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500 dark:bg-indigo-950/40"
                  : "border-border hover:bg-muted/60"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <Badge variant="default" className="text-[10px] px-1.5 py-0">
                  BYOK
                </Badge>
              </div>
              <span className="mt-2 text-xs font-semibold text-foreground">
                Google Gemini
              </span>
              <span className="text-[11px] text-muted-foreground">
                gemini-2.5-flash
              </span>
            </button>

            <button
              type="button"
              onClick={() => switchProvider("openai-compatible")}
              className={cn(
                "flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer",
                draft.provider === "openai-compatible"
                  ? "border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500 dark:bg-indigo-950/40"
                  : "border-border hover:bg-muted/60"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <KeyRound className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <Badge variant="neutral" className="text-[10px] px-1.5 py-0">
                  BYOK
                </Badge>
              </div>
              <span className="mt-2 text-xs font-semibold text-foreground">
                OpenAI-Compatible
              </span>
              <span className="text-[11px] text-muted-foreground">
                Groq / OpenRouter / LM Studio
              </span>
            </button>
          </div>

          {/* Provider-Specific Fields */}
          {draft.provider === "ollama" && (
            <div className="space-y-4 rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-foreground">
                  Ollama Server Status
                </span>
                <div className="flex items-center gap-2">
                  {ollamaStatus.connected ? (
                    <Badge variant="success">
                      Connected ({ollamaStatus.models.length} models found)
                    </Badge>
                  ) : (
                    <Badge variant="warning">Offline</Badge>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRefreshOllama(draft.baseUrl)}
                  >
                    <RefreshCw
                      className={cn(
                        "h-3.5 w-3.5",
                        ollamaStatus.checking && "animate-spin"
                      )}
                    />
                    Detect
                  </Button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Ollama Base URL
                </label>
                <input
                  type="url"
                  value={draft.baseUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, baseUrl: e.target.value })
                  }
                  placeholder="http://localhost:11434"
                  className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Local Model
                </label>
                <select
                  value={draft.model}
                  onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                  className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
                >
                  {modelOptions.map((modelName) => {
                    const isInstalled = ollamaStatus.models.some(
                      (m) => m.name === modelName
                    );
                    return (
                      <option key={modelName} value={modelName}>
                        {modelName}{" "}
                        {isInstalled ? "(Installed)" : "(Recommended)"}
                      </option>
                    );
                  })}
                </select>
              </div>

              {!ollamaStatus.connected && (
                <div className="rounded-lg border border-amber-300/70 bg-amber-50/80 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200 space-y-2">
                  <p className="font-medium">
                    Ollama not detected on {draft.baseUrl}. Quick setup:
                  </p>
                  <div className="flex items-center justify-between gap-2 rounded-md bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-100">
                    <code>ollama pull {draft.model || "qwen3:8b"}</code>
                    <button
                      type="button"
                      onClick={handleCopyCommand}
                      className="text-slate-300 hover:text-white cursor-pointer"
                    >
                      {copiedCmd ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {draft.provider === "gemini" && (
            <div className="space-y-4 rounded-xl border border-border bg-muted/30 p-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Google Gemini API Key
                </label>
                <div className="relative">
                  <input
                    type={showKey ? "text" : "password"}
                    value={draft.apiKey}
                    onChange={(e) =>
                      setDraft({ ...draft, apiKey: e.target.value })
                    }
                    placeholder="AIzaSy..."
                    required
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 pr-10 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {showKey ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Gemini Model
                </label>
                <select
                  value={draft.model}
                  onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                  className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
                >
                  {GEMINI_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {draft.provider === "openai-compatible" && (
            <div className="space-y-4 rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex flex-wrap gap-1.5">
                {OPENAI_COMPATIBLE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        baseUrl: preset.baseUrl,
                        model:
                          preset.label.startsWith("LM Studio") &&
                          lmStudioModels.length > 0
                            ? lmStudioModels[0]
                            : preset.model,
                      })
                    }
                    className="rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-indigo-400 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {draft.baseUrl.includes("1234") && lmStudioModels.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <span className="font-medium">Detected in LM Studio:</span>
                  {lmStudioModels.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDraft({ ...draft, model: m })}
                      className={cn(
                        "rounded-md px-2 py-0.5 font-mono text-[11px] cursor-pointer border",
                        draft.model === m
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-card text-foreground border-border hover:border-emerald-500"
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  API Base URL
                </label>
                <input
                  type="url"
                  value={draft.baseUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, baseUrl: e.target.value })
                  }
                  placeholder="https://api.groq.com/openai/v1"
                  required
                  className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  API Key (optional for local LM Studio)
                </label>
                <div className="relative">
                  <input
                    type={showKey ? "text" : "password"}
                    value={draft.apiKey}
                    onChange={(e) =>
                      setDraft({ ...draft, apiKey: e.target.value })
                    }
                    placeholder="sk-... or gsk_..."
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 pr-10 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {showKey ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Model Name
                </label>
                <input
                  type="text"
                  value={draft.model}
                  onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                  placeholder="llama-3.3-70b-versatile"
                  required
                  className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Privacy Note */}
          <div className="flex items-start gap-2 rounded-lg bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
            <span>
              Your configuration and API keys are stored strictly in your
              browser&apos;s <code className="font-mono">localStorage</code> and
              forwarded only when you trigger an analysis.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save AI Settings</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
