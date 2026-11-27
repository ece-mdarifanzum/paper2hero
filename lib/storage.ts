import {
  AIConfig,
  AIConfigSchema,
  DEFAULT_AI_CONFIG,
  LanguageMode,
  SavedPaper,
} from "./schemas";

const KEYS = {
  AI_CONFIG: "paper2hero:ai-config:v1",
  PAPERS: "paper2hero:papers:v1",
  ACTIVE_PAPER_ID: "paper2hero:active-paper-id:v1",
  LANGUAGE: "paper2hero:language:v1",
  THEME: "paper2hero:theme:v1",
} as const;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadAIConfig(): AIConfig {
  if (!isBrowser()) return DEFAULT_AI_CONFIG;
  try {
    const raw = window.localStorage.getItem(KEYS.AI_CONFIG);
    if (!raw) return DEFAULT_AI_CONFIG;
    return AIConfigSchema.parse(JSON.parse(raw));
  } catch {
    return DEFAULT_AI_CONFIG;
  }
}

export function saveAIConfig(config: AIConfig): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(KEYS.AI_CONFIG, JSON.stringify(config));
  } catch {
    // Ignore quota errors
  }
}

export function loadSavedPapers(): SavedPaper[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(KEYS.PAPERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedPaper[]) : [];
  } catch {
    return [];
  }
}

export function saveSavedPapers(papers: SavedPaper[]): void {
  if (!isBrowser()) return;
  try {
    // Strip transient blob: URLs before persisting to localStorage
    const serializable = papers.map((p) => ({
      ...p,
      pdfUrl: p.pdfUrl?.startsWith("blob:") ? undefined : p.pdfUrl,
    }));
    window.localStorage.setItem(KEYS.PAPERS, JSON.stringify(serializable));
  } catch {
    // Ignore quota errors
  }
}

export function loadActivePaperId(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(KEYS.ACTIVE_PAPER_ID);
  } catch {
    return null;
  }
}

export function saveActivePaperId(id: string | null): void {
  if (!isBrowser()) return;
  try {
    if (id) {
      window.localStorage.setItem(KEYS.ACTIVE_PAPER_ID, id);
    } else {
      window.localStorage.removeItem(KEYS.ACTIVE_PAPER_ID);
    }
  } catch {
    // Ignore
  }
}

export function loadLanguage(): LanguageMode {
  if (!isBrowser()) return "bn";
  try {
    const val = window.localStorage.getItem(KEYS.LANGUAGE);
    return val === "en" ? "en" : "bn";
  } catch {
    return "bn";
  }
}

export function saveLanguage(lang: LanguageMode): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(KEYS.LANGUAGE, lang);
  } catch {
    // Ignore
  }
}

export type ThemeMode = "light" | "dark";

export function loadTheme(): ThemeMode {
  if (!isBrowser()) return "light";
  try {
    const val = window.localStorage.getItem(KEYS.THEME);
    if (val === "dark" || val === "light") return val;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
}

export function saveTheme(theme: ThemeMode): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(KEYS.THEME, theme);
  } catch {
    // Ignore
  }
}
