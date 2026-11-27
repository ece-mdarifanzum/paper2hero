"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AISettingsModal } from "@/components/AISettingsModal";
import { CodeMapperPane } from "@/components/CodeMapperPane";
import { ComparisonMatrix } from "@/components/ComparisonMatrix";
import { FourQuestionLock } from "@/components/FourQuestionLock";
import { GuidedReaderPane } from "@/components/GuidedReaderPane";
import { ActiveView, Navbar, OllamaStatus } from "@/components/Navbar";
import {
  AnalysisErrorState,
  PdfUploadZone,
} from "@/components/PdfUploadZone";
import { PdfViewerPane } from "@/components/PdfViewerPane";
import { DEMO_PAPER, DEMO_PAPER_ID } from "@/lib/demo-data";
import {
  AIConfig,
  CodeMappingResponse,
  DEFAULT_AI_CONFIG,
  FourQuestionsData,
  LanguageMode,
  PaperAnalysis,
  SavedPaper,
} from "@/lib/schemas";
import {
  loadActivePaperId,
  loadAIConfig,
  loadLanguage,
  loadSavedPapers,
  loadTheme,
  saveActivePaperId,
  saveAIConfig,
  saveLanguage,
  saveSavedPapers,
  saveTheme,
  ThemeMode,
} from "@/lib/storage";

export default function HomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [language, setLanguage] = useState<LanguageMode>("bn");
  const [aiConfig, setAiConfig] = useState<AIConfig>(DEFAULT_AI_CONFIG);
  const [savedPapers, setSavedPapers] = useState<SavedPaper[]>([]);
  const [activePaperId, setActivePaperId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>("reader");
  const [showUploadScreen, setShowUploadScreen] = useState<boolean>(true);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fourQOpen, setFourQOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<AnalysisErrorState | null>(
    null
  );
  const analyzeAbortRef = useRef<AbortController | null>(null);

  const [ollamaStatus, setOllamaStatus] = useState<OllamaStatus>({
    connected: false,
    checking: false,
    models: [],
  });
  const [lmStudioModels, setLmStudioModels] = useState<string[]>([]);

  const refreshLocalProviders = useCallback(async (ollamaBaseUrl: string) => {
    setOllamaStatus((prev) => ({ ...prev, checking: true }));
    try {
      const [ollamaRes, lmsRes] = await Promise.all([
        fetch(
          `/api/ollama/models?baseUrl=${encodeURIComponent(ollamaBaseUrl)}`
        ).then((r) => r.json()),
        fetch("/api/lmstudio/models").then((r) => r.json()),
      ]);

      const ollamaConnected = Boolean(ollamaRes.connected);
      const lmsList = Array.isArray(lmsRes.models)
        ? (lmsRes.models as string[])
        : [];

      setOllamaStatus({
        connected: ollamaConnected,
        checking: false,
        models: Array.isArray(ollamaRes.models) ? ollamaRes.models : [],
      });
      setLmStudioModels(lmsList);

      // If user hasn't saved a custom config yet and Ollama is offline while LM Studio is active,
      // auto-select LM Studio's best available local model (preferring gemma over coder for Bangla).
      const hasStoredConfig = Boolean(
        typeof window !== "undefined" &&
          window.localStorage.getItem("paper2hero:ai-config:v1")
      );
      if (!hasStoredConfig && !ollamaConnected && lmsList.length > 0) {
        const preferred =
          lmsList.find((m) => m.toLowerCase().includes("gemma")) ?? lmsList[0];
        setAiConfig({
          provider: "openai-compatible",
          baseUrl: "http://localhost:1234/v1",
          apiKey: "",
          model: preferred,
        });
      }
    } catch {
      setOllamaStatus({ connected: false, checking: false, models: [] });
    }
  }, []);

  const refreshOllamaModels = useCallback(
    async (baseUrl: string) => {
      await refreshLocalProviders(baseUrl);
    },
    [refreshLocalProviders]
  );

  // Hydrate browser localStorage after initial SSR shell renders immediately
  useEffect(() => {
    const timer = setTimeout(() => {
      const initialTheme = loadTheme();
      const initialLang = loadLanguage();
      const initialConfig = loadAIConfig();
      const initialPapers = loadSavedPapers();
      const storedActiveId = loadActivePaperId();

      setTheme(initialTheme);
      setLanguage(initialLang);
      setAiConfig(initialConfig);
      setSavedPapers(initialPapers);

      if (
        storedActiveId &&
        initialPapers.some((p) => p.id === storedActiveId)
      ) {
        setActivePaperId(storedActiveId);
        setShowUploadScreen(false);
      } else if (initialPapers.length > 0) {
        setActivePaperId(initialPapers[0].id);
        setShowUploadScreen(false);
      }

      document.documentElement.classList.toggle(
        "dark",
        initialTheme === "dark"
      );
      setHydrated(true);
      refreshOllamaModels(initialConfig.baseUrl);
    }, 0);

    return () => clearTimeout(timer);
  }, [refreshOllamaModels]);

  // Sync DOM dark class
  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme, hydrated]);

  // Persist papers & active ID
  useEffect(() => {
    if (!hydrated) return;
    saveSavedPapers(savedPapers);
  }, [savedPapers, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveActivePaperId(activePaperId);
  }, [activePaperId, hydrated]);

  const activePaper = useMemo(
    () => savedPapers.find((p) => p.id === activePaperId) ?? null,
    [savedPapers, activePaperId]
  );

  const handleToggleTheme = () => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(next);
    saveTheme(next);
  };

  const handleChangeLanguage = (lang: LanguageMode) => {
    setLanguage(lang);
    saveLanguage(lang);
  };

  const handleSaveAIConfig = (nextConfig: AIConfig) => {
    setAiConfig(nextConfig);
    saveAIConfig(nextConfig);
    setAnalysisError(null);
    if (nextConfig.provider === "ollama") {
      refreshOllamaModels(nextConfig.baseUrl);
    }
  };

  const handleTryDemo = () => {
    analyzeAbortRef.current?.abort();
    setIsAnalyzing(false);
    setAnalysisError(null);
    setSavedPapers((prev) => {
      const exists = prev.some((p) => p.id === DEMO_PAPER_ID);
      if (exists) return prev;
      return [DEMO_PAPER, ...prev];
    });
    setActivePaperId(DEMO_PAPER_ID);
    setActiveView("reader");
    setShowUploadScreen(false);
  };

  const handleCancelAnalysis = () => {
    analyzeAbortRef.current?.abort();
    analyzeAbortRef.current = null;
    setIsAnalyzing(false);
  };

  const handleUploadPdf = async (file: File) => {
    analyzeAbortRef.current?.abort();
    const controller = new AbortController();
    analyzeAbortRef.current = controller;

    setAnalysisError(null);
    setIsAnalyzing(true);
    const localBlobUrl = URL.createObjectURL(file);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("config", JSON.stringify(aiConfig));

      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      const data = await res.json();
      if (!res.ok) {
        URL.revokeObjectURL(localBlobUrl);
        setAnalysisError({
          message: data.error || "Failed to analyze PDF.",
          code: data.code,
          hint: data.hint,
        });
        return;
      }

      const analysis = data.analysis as PaperAnalysis;
      const newPaper: SavedPaper = {
        id: `paper-${Date.now()}`,
        fileName: file.name,
        analyzedAt: new Date().toISOString(),
        pdfUrl: localBlobUrl,
        bibtex: data.bibtex,
        providerUsed: data.meta?.providerUsed ?? aiConfig.provider,
        modelUsed: data.meta?.modelUsed ?? aiConfig.model,
        pageCount: data.meta?.totalPages,
        extractedCharCount: data.meta?.rawCharCount,
        analysis,
        userFourQuestions: {
          bn: { ...analysis.bn.fourQuestions },
          en: { ...analysis.en.fourQuestions },
        },
        mastered: false,
      };

      setSavedPapers((prev) => [newPaper, ...prev]);
      setActivePaperId(newPaper.id);
      setActiveView("reader");
      setShowUploadScreen(false);
    } catch (err) {
      URL.revokeObjectURL(localBlobUrl);
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setAnalysisError({
        message:
          err instanceof Error
            ? err.message
            : "Unexpected error during PDF analysis.",
      });
    } finally {
      setIsAnalyzing(false);
      analyzeAbortRef.current = null;
    }
  };

  const handleImportIdentifier = async (identifier: string) => {
    analyzeAbortRef.current?.abort();
    const controller = new AbortController();
    analyzeAbortRef.current = controller;

    setAnalysisError(null);
    setIsAnalyzing(true);

    try {
      const res = await fetch("/api/import-paper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, config: aiConfig }),
        signal: controller.signal,
      });

      const data = await res.json();
      if (!res.ok) {
        setAnalysisError({
          message: data.error || "Failed to import paper.",
          code: data.code,
          hint: data.hint,
          bibtex: data.bibtex,
        });
        return;
      }

      const analysis = data.analysis as PaperAnalysis;
      const newPaper: SavedPaper = {
        id: `paper-${Date.now()}`,
        fileName: data.meta?.fileName || "imported-paper.pdf",
        analyzedAt: new Date().toISOString(),
        pdfUrl: data.meta?.pdfProxyUrl,
        sourceUrl: data.meta?.sourceUrl,
        arxivId: data.meta?.arxivId,
        doi: data.meta?.doi,
        bibtex: data.bibtex,
        providerUsed: data.meta?.providerUsed ?? aiConfig.provider,
        modelUsed: data.meta?.modelUsed ?? aiConfig.model,
        pageCount: data.meta?.totalPages,
        extractedCharCount: data.meta?.rawCharCount,
        analysis,
        userFourQuestions: {
          bn: { ...analysis.bn.fourQuestions },
          en: { ...analysis.en.fourQuestions },
        },
        mastered: false,
      };

      setSavedPapers((prev) => [newPaper, ...prev]);
      setActivePaperId(newPaper.id);
      setActiveView("reader");
      setShowUploadScreen(false);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setAnalysisError({
        message:
          err instanceof Error
            ? err.message
            : "Unexpected error importing paper.",
      });
    } finally {
      setIsAnalyzing(false);
      analyzeAbortRef.current = null;
    }
  };

  const handleAttachLocalPdf = (file: File) => {
    if (!activePaper) return;
    const blobUrl = URL.createObjectURL(file);
    setSavedPapers((prev) =>
      prev.map((p) =>
        p.id === activePaper.id ? { ...p, pdfUrl: blobUrl } : p
      )
    );
  };

  const handleSaveFourQuestions = (
    answers: FourQuestionsData,
    markMastered: boolean
  ) => {
    if (!activePaper) return;
    setSavedPapers((prev) =>
      prev.map((p) =>
        p.id === activePaper.id
          ? {
              ...p,
              mastered: markMastered,
              userFourQuestions: {
                ...p.userFourQuestions,
                [language]: answers,
              },
            }
          : p
      )
    );
  };

  const handleSaveCodeMapping = (
    paperId: string,
    repoUrl: string,
    lang: LanguageMode,
    data: CodeMappingResponse
  ) => {
    setSavedPapers((prev) =>
      prev.map((p) =>
        p.id === paperId
          ? {
              ...p,
              codeMappings: { repoUrl, language: lang, data },
            }
          : p
      )
    );
  };

  const handleDeletePaper = (paperId: string) => {
    setSavedPapers((prev) => {
      const filtered = prev.filter((p) => p.id !== paperId);
      if (activePaperId === paperId) {
        setActivePaperId(filtered[0]?.id ?? null);
        if (filtered.length === 0) {
          setShowUploadScreen(true);
        }
      }
      return filtered;
    });
  };

  const handleSwitchToLmStudio = (model: string) => {
    const nextConfig: AIConfig = {
      provider: "openai-compatible",
      baseUrl: "http://localhost:1234/v1",
      apiKey: "",
      model,
    };
    handleSaveAIConfig(nextConfig);
  };

  const handleOpenPaper = (paperId: string) => {
    setActivePaperId(paperId);
    setActiveView("reader");
    setShowUploadScreen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar
        activeView={activeView}
        onChangeView={(view) => {
          setActiveView(view);
          if (view !== "reader") setShowUploadScreen(false);
        }}
        paperCount={savedPapers.length}
        hasActivePaper={Boolean(activePaper)}
        aiConfig={aiConfig}
        ollamaStatus={ollamaStatus}
        lmStudioConnected={lmStudioModels.length > 0}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
        onTryDemo={handleTryDemo}
        onNewUpload={() => {
          setActiveView("reader");
          setShowUploadScreen(true);
        }}
      />

      <main className="flex-1">
        {activeView === "matrix" && (
          <ComparisonMatrix
            papers={savedPapers}
            language={language}
            aiConfig={aiConfig}
            onChangeLanguage={handleChangeLanguage}
            onOpenPaper={handleOpenPaper}
            onDeletePaper={handleDeletePaper}
            onTryDemo={handleTryDemo}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeView === "code-mapper" && (
          <CodeMapperPane
            paper={activePaper}
            aiConfig={aiConfig}
            language={language}
            onChangeLanguage={handleChangeLanguage}
            onSaveCodeMapping={handleSaveCodeMapping}
            onTryDemo={handleTryDemo}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeView === "reader" && (
          <>
            {showUploadScreen || !activePaper ? (
              <PdfUploadZone
                aiConfig={aiConfig}
                isAnalyzing={isAnalyzing}
                error={analysisError}
                savedPapers={savedPapers}
                lmStudioModels={lmStudioModels}
                onSwitchToLmStudio={handleSwitchToLmStudio}
                onUploadFile={handleUploadPdf}
                onImportIdentifier={handleImportIdentifier}
                onCancelAnalysis={handleCancelAnalysis}
                onTryDemo={handleTryDemo}
                onOpenSettings={() => setSettingsOpen(true)}
                onSelectSavedPaper={handleOpenPaper}
              />
            ) : (
              <div className="mx-auto max-w-[1600px] px-4 py-4 sm:px-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:h-[calc(100vh-5.5rem)]">
                  {/* Left Pane: Embedded PDF Viewer */}
                  <div className="lg:col-span-5 h-[520px] lg:h-full">
                    <PdfViewerPane
                      title={activePaper.analysis.metadata.title}
                      fileName={activePaper.fileName}
                      pdfUrl={activePaper.pdfUrl}
                      modalOpen={settingsOpen || fourQOpen}
                      onAttachLocalPdf={handleAttachLocalPdf}
                    />
                  </div>

                  {/* Right Pane: Guided 3-Pass Reader */}
                  <div className="lg:col-span-7 h-auto lg:h-full">
                    <GuidedReaderPane
                      paper={activePaper}
                      allPapers={savedPapers}
                      language={language}
                      onChangeLanguage={handleChangeLanguage}
                      onSelectPaper={handleOpenPaper}
                      onDeletePaper={handleDeletePaper}
                      onOpenFourQuestions={() => setFourQOpen(true)}
                      onGoToCodeMapper={() => setActiveView("code-mapper")}
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Modals */}
      {settingsOpen && (
        <AISettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          config={aiConfig}
          onSave={handleSaveAIConfig}
          ollamaStatus={ollamaStatus}
          lmStudioModels={lmStudioModels}
          onRefreshOllama={refreshOllamaModels}
        />
      )}

      {fourQOpen && activePaper && (
        <FourQuestionLock
          key={`${activePaper.id}-${language}`}
          open={fourQOpen}
          onClose={() => setFourQOpen(false)}
          paperTitle={activePaper.analysis.metadata.title}
          language={language}
          aiDraft={activePaper.analysis[language].fourQuestions}
          savedAnswers={activePaper.userFourQuestions[language]}
          mastered={activePaper.mastered}
          onSaveAnswers={handleSaveFourQuestions}
        />
      )}
    </div>
  );
}
