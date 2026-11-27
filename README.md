# Paper2Hero — Guided AI Research Paper Assistant (বাংলা + Academic English)

**Paper2Hero** is a local-first, privacy-friendly AI research paper reading assistant built for STEM students and non-native English researchers with first-class **Bangla (সহজ বাংলা)** and **Academic English** support.

Turn dense academic PDFs into structured mastery using **Keshav's 3-Pass Reading Method**, an **Active 4-Question Lock**, an **Auto-Synced Literature Review Matrix** (with 1-click Overleaf LaTeX export), and a **Paper-to-GitHub Code Mapper**.

---

## Key Features

- **Local-First Free AI + Optional Cloud BYOK (`lib/ai-provider.ts`)**
  - **Ollama** (`http://localhost:11434`) with auto-detected installed models and Zod-schema structured JSON output (`temperature: 0.2`).
  - **LM Studio** (`http://localhost:1234/v1`) auto-detection when Ollama is offline, using strict `json_schema` GBNF mode.
  - **Google Gemini API** (`gemini-2.5-flash`, `gemini-2.5-pro`) and **OpenAI-Compatible APIs** (Groq, OpenRouter, OpenAI) via client-side `localStorage` BYOK settings.
- **1-Click Demo Mode**: Load *Uncertainty-Aware Multimodal Temporal Fusion for Cyber-Attack Detection* immediately with an embedded PDF and bilingual analysis—even offline with no API key.
- **Split-Screen Guided 3-Pass Reader**:
  - **Pass 1 (5-Min Triage)**: TL;DR, Problem Statement, Key Contributions, and a **Keep / Maybe / Skip** relevance verdict.
  - **Pass 2 (Core Concepts)**: **Input → Processing → Output** pipeline with real-life analogies, Datasets & Metrics, Quantitative Results, and a **5-Term Technical Glossary** in simple Bangla and English.
  - **Pass 3 (Critique & Gaps)**: Author-stated limitations, "Devil's Advocate" critique questions, and **3 Concrete Research Gaps** for future work.
- **Active 4-Question Lock**: Editable 4-takeaway mastery checklist before marking a paper **Mastered**.
- **Auto-Synced Literature Matrix + 1-Click Export**: Compare analyzed papers side-by-side and export to **Overleaf LaTeX (`booktabs`)**, **Markdown**, or **UTF-8 BOM CSV**.
- **Paper + GitHub Code Mapper**: Paste any public GitHub repository URL to inspect `.py` model files and map paper equations directly to Python/PyTorch code blocks.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4 + Lucide Icons + `Inter`, `Hind Siliguri`, and `JetBrains Mono` (`next/font/google`)
- **Validation:** `zod` v4 (`z.toJSONSchema` + strict runtime validation)
- **PDF Extraction:** `unpdf` (server-side text extraction with academic section prioritization)
- **AI SDKs:** `@google/genai`, Ollama `/api/chat`, OpenAI-compatible `/v1/chat/completions`

---

## Getting Started

### 1. Install & Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 2. Connect Free Local AI (Ollama or LM Studio)

**Option A — Ollama:**
```bash
ollama pull qwen3:8b
ollama serve
```

**Option B — LM Studio:**
```bash
lms server start --port 1234
lms load google/gemma-4-e4b -y --context-length 8192 --parallel 1 --gpu max
```

**Option C — Cloud BYOK:**
Click **AI Settings** in the top bar and enter a Google Gemini, Groq, OpenRouter, or OpenAI API key.

---

## API Routes

| Route | Method | Description |
| --- | --- | --- |
| `/api/ollama/models` | `GET` | Checks local Ollama `/api/tags` status and returns installed models |
| `/api/lmstudio/models` | `GET` | Detects locally running LM Studio models on port `1234` |
| `/api/analyze` | `POST` | Extracts PDF text via `unpdf`, invokes active AI provider, validates bilingual 3-Pass JSON |
| `/api/map-code` | `POST` | Fetches `.py` model files via GitHub REST API and maps equations to code |

---

## Production Build & SEO

Paper2Hero includes Next.js App Router SEO metadata, OpenGraph & Twitter preview cards (`/opengraph-image`), dynamic favicon (`/icon`), `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, and `SoftwareApplication` JSON-LD structured data.

```bash
npx tsc --noEmit
npm run lint
npm run build
```
