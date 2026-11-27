"use client";

import React from "react";
import {
  BookOpen,
  Code2,
  Cpu,
  Moon,
  Settings2,
  Sparkles,
  Sun,
  Table2,
  Upload,
} from "lucide-react";
import { AIConfig } from "@/lib/schemas";
import { ThemeMode } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

export type ActiveView = "reader" | "matrix" | "code-mapper";

export interface OllamaStatus {
  connected: boolean;
  checking: boolean;
  models: Array<{ name: string; parameterSize?: string }>;
}

interface NavbarProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  paperCount: number;
  hasActivePaper: boolean;
  aiConfig: AIConfig;
  ollamaStatus: OllamaStatus;
  lmStudioConnected?: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onTryDemo: () => void;
  onNewUpload: () => void;
}

export function Navbar({
  activeView,
  onChangeView,
  paperCount,
  hasActivePaper,
  aiConfig,
  ollamaStatus,
  lmStudioConnected = false,
  theme,
  onToggleTheme,
  onOpenSettings,
  onTryDemo,
  onNewUpload,
}: NavbarProps) {
  const renderAiStatusBadge = () => {
    if (aiConfig.provider === "ollama") {
      if (ollamaStatus.checking) {
        return (
          <button
            onClick={onOpenSettings}
            className="cursor-pointer"
            title="Checking local Ollama server..."
          >
            <Badge variant="neutral">
              <span className="h-2 w-2 rounded-full bg-slate-400 animate-pulse" />
              Checking Ollama...
            </Badge>
          </button>
        );
      }
      if (ollamaStatus.connected) {
        return (
          <button
            onClick={onOpenSettings}
            className="cursor-pointer"
            title={`Connected to ${aiConfig.baseUrl} (${aiConfig.model})`}
          >
            <Badge variant="success">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Local AI Connected
            </Badge>
          </button>
        );
      }
      return (
        <button
          onClick={onOpenSettings}
          className="cursor-pointer"
          title="Ollama is offline — click to configure or switch to a Cloud API"
        >
          <Badge variant="warning">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            Ollama Offline
          </Badge>
        </button>
      );
    }

    const isLocalLmStudio =
      aiConfig.provider === "openai-compatible" &&
      (aiConfig.baseUrl.includes("localhost:1234") ||
        aiConfig.baseUrl.includes("127.0.0.1:1234"));

    if (isLocalLmStudio && lmStudioConnected) {
      return (
        <button
          onClick={onOpenSettings}
          className="cursor-pointer"
          title={`LM Studio Connected (${aiConfig.model})`}
        >
          <Badge variant="success">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="max-w-[165px] truncate">
              Local AI Connected ({aiConfig.model.split("/").pop()})
            </span>
          </Badge>
        </button>
      );
    }

    const label =
      aiConfig.provider === "gemini"
        ? `Gemini: ${aiConfig.model}`
        : `API: ${aiConfig.model}`;
    return (
      <button
        onClick={onOpenSettings}
        className="cursor-pointer"
        title="Click to edit Cloud API settings"
      >
        <Badge variant="default">
          <Cpu className="h-3 w-3" />
          <span className="max-w-[140px] truncate">{label}</span>
        </Badge>
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex h-15 max-w-[1600px] items-center justify-between gap-2 px-4 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onNewUpload}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm group-hover:scale-105 transition-transform">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold tracking-tight text-foreground whitespace-nowrap">
                  Paper2Hero
                </span>
                <span className="hidden xl:inline-flex rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 font-bangla whitespace-nowrap">
                  বাংলা + EN
                </span>
              </div>
              <p className="hidden 2xl:block text-[11px] text-muted-foreground leading-none whitespace-nowrap">
                Guided 3-Pass STEM Research Assistant
              </p>
            </div>
          </button>
        </div>

        {/* Center Workspace Switcher */}
        <nav className="hidden lg:flex items-center gap-1 rounded-xl border border-border bg-muted/60 p-1 shrink-0">
          <button
            onClick={() => onChangeView("reader")}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer whitespace-nowrap",
              activeView === "reader"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            3-Pass Reader
          </button>
          <button
            onClick={() => onChangeView("matrix")}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer whitespace-nowrap",
              activeView === "matrix"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Table2 className="h-3.5 w-3.5 shrink-0" />
            Matrix
            {paperCount > 0 && (
              <span className="ml-0.5 rounded-full bg-indigo-600 px-1.5 py-0.2 text-[10px] text-white">
                {paperCount}
              </span>
            )}
          </button>
          <button
            onClick={() => onChangeView("code-mapper")}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer whitespace-nowrap",
              activeView === "code-mapper"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Code2 className="h-3.5 w-3.5 shrink-0" />
            Code Mapper
          </button>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center">{renderAiStatusBadge()}</div>

          {hasActivePaper && (
            <Button
              variant="outline"
              size="sm"
              onClick={onNewUpload}
              className="hidden xl:inline-flex"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload PDF
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={onTryDemo}
            className="border border-indigo-200/80 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-900/70"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Try Demo Paper</span>
            <span className="sm:hidden">Demo</span>
          </Button>

          <Button variant="outline" size="sm" onClick={onOpenSettings}>
            <Settings2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">AI Settings</span>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleTheme}
            aria-label="Toggle dark or light theme"
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Nav Bar */}
      <div className="flex lg:hidden items-center justify-between border-t border-border px-3 py-1.5 bg-muted/30 overflow-x-auto gap-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => onChangeView("reader")}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer",
              activeView === "reader"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground"
            )}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Reader
          </button>
          <button
            onClick={() => onChangeView("matrix")}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer",
              activeView === "matrix"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground"
            )}
          >
            <Table2 className="h-3.5 w-3.5" />
            Matrix ({paperCount})
          </button>
          <button
            onClick={() => onChangeView("code-mapper")}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer",
              activeView === "code-mapper"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground"
            )}
          >
            <Code2 className="h-3.5 w-3.5" />
            Code Map
          </button>
        </div>
        <div className="sm:hidden">{renderAiStatusBadge()}</div>
      </div>
    </header>
  );
}
