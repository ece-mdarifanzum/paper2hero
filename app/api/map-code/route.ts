import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AIProviderError, generateStructuredOutput } from "@/lib/ai-provider";
import {
  AIConfigSchema,
  CodeMappingResponseSchema,
  DEFAULT_AI_CONFIG,
} from "@/lib/schemas";

const RequestBodySchema = z.object({
  repoUrl: z.string().min(1),
  methodologyContext: z.string().min(10),
  language: z.enum(["bn", "en"]).default("bn"),
  aiConfig: AIConfigSchema.optional(),
});

interface ParsedGitHubRepo {
  owner: string;
  repo: string;
  branchHint?: string;
  pathHint?: string;
}

function parseGitHubUrl(rawUrl: string): ParsedGitHubRepo | null {
  try {
    const url = new URL(rawUrl.trim());
    if (!/^(www\.)?github\.com$/i.test(url.hostname)) {
      return null;
    }
    const parts = url.pathname
      .replace(/\.git$/i, "")
      .split("/")
      .filter(Boolean);
    if (parts.length < 2) return null;

    const owner = parts[0];
    const repo = parts[1];
    let branchHint: string | undefined;
    let pathHint: string | undefined;

    if (parts[2] === "tree" && parts[3]) {
      branchHint = parts[3];
      if (parts.length > 4) {
        pathHint = parts.slice(4).join("/");
      }
    }

    return { owner, repo, branchHint, pathHint };
  } catch {
    return null;
  }
}

function scorePythonFile(filePath: string, pathHint?: string): number {
  const lower = filePath.toLowerCase();
  if (
    lower.includes("test") ||
    lower.endsWith("setup.py") ||
    lower.endsWith("__init__.py") ||
    lower.includes("/docs/") ||
    lower.includes("/scripts/")
  ) {
    return -10;
  }

  let score = 10;
  if (pathHint && lower.startsWith(pathHint.toLowerCase())) {
    score += 30;
  }
  const highPriorityKeywords = [
    "model",
    "net",
    "fusion",
    "architecture",
    "encoder",
    "decoder",
    "attention",
    "transformer",
    "module",
    "layer",
    "loss",
    "train",
  ];
  for (const kw of highPriorityKeywords) {
    if (lower.includes(kw)) {
      score += 25;
    }
  }
  // Prefer shallower model files first
  const depth = filePath.split("/").length;
  score -= depth * 2;
  return score;
}

const GITHUB_HEADERS = {
  Accept: "application/vnd.github+json",
  "User-Agent": "Paper2Hero-Research-Assistant",
};

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = RequestBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid request payload. Provide a valid GitHub repo URL and methodology context.",
          code: "INVALID_INPUT",
        },
        { status: 400 }
      );
    }

    const { repoUrl, methodologyContext, language } = parsed.data;
    const aiConfig = parsed.data.aiConfig ?? DEFAULT_AI_CONFIG;
    const gh = parseGitHubUrl(repoUrl);

    if (!gh) {
      return NextResponse.json(
        {
          error: "Please enter a valid public GitHub repository URL (e.g., https://github.com/owner/repo).",
          code: "INVALID_INPUT",
        },
        { status: 400 }
      );
    }

    // 1. Fetch repository metadata to resolve default branch
    const repoRes = await fetch(
      `https://api.github.com/repos/${gh.owner}/${gh.repo}`,
      { headers: GITHUB_HEADERS, signal: AbortSignal.timeout(10_000) }
    );

    if (!repoRes.ok) {
      const statusMsg =
        repoRes.status === 404
          ? `Repository ${gh.owner}/${gh.repo} was not found or is private.`
          : repoRes.status === 403
          ? "GitHub API rate limit reached. Try again in a minute."
          : `GitHub returned HTTP ${repoRes.status}.`;
      return NextResponse.json(
        { error: statusMsg, code: "GITHUB_ERROR" },
        { status: repoRes.status === 404 ? 404 : 502 }
      );
    }

    const repoMeta = (await repoRes.json()) as {
      default_branch?: string;
      description?: string;
    };
    const branch = gh.branchHint || repoMeta.default_branch || "main";

    // 2. Fetch recursive file tree
    const treeRes = await fetch(
      `https://api.github.com/repos/${gh.owner}/${gh.repo}/git/trees/${encodeURIComponent(
        branch
      )}?recursive=1`,
      { headers: GITHUB_HEADERS, signal: AbortSignal.timeout(12_000) }
    );

    if (!treeRes.ok) {
      return NextResponse.json(
        {
          error: `Could not read repository file tree on branch "${branch}".`,
          code: "GITHUB_ERROR",
        },
        { status: 502 }
      );
    }

    const treeData = (await treeRes.json()) as {
      tree?: Array<{ path: string; type: string; size?: number }>;
    };

    const allPyFiles = (treeData.tree ?? []).filter(
      (item) =>
        item.type === "blob" &&
        item.path.endsWith(".py") &&
        (item.size ?? 0) < 120_000
    );

    const pathPrefix = gh.pathHint
      ? `${gh.pathHint.toLowerCase().replace(/\/+$/, "")}/`
      : null;

    const pathScoped = pathPrefix
      ? allPyFiles.filter((item) =>
          item.path.toLowerCase().startsWith(pathPrefix)
        )
      : [];

    const candidateFiles = pathScoped.length > 0 ? pathScoped : allPyFiles;

    const isLocalModel =
      aiConfig.provider === "ollama" ||
      aiConfig.baseUrl.includes("localhost") ||
      aiConfig.baseUrl.includes("127.0.0.1");

    const pyFiles = candidateFiles
      .map((item) => ({
        path: item.path,
        score: scorePythonFile(item.path, gh.pathHint),
      }))
      .filter((item) => item.score > 0 || pathScoped.length > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, isLocalModel ? 3 : 5);

    if (pyFiles.length === 0) {
      return NextResponse.json(
        {
          error:
            "No Python (.py) model files were found in this repository. Try a repository containing PyTorch/TensorFlow model code.",
          code: "NO_PYTHON_FILES",
        },
        { status: 404 }
      );
    }

    // 3. Fetch raw contents of top Python files up to char budget
    let totalChars = 0;
    const MAX_CODE_CHARS = isLocalModel ? 8000 : 18000;
    const loadedFiles: Array<{ path: string; content: string }> = [];

    for (const file of pyFiles) {
      if (totalChars >= MAX_CODE_CHARS) break;
      const rawUrl = `https://raw.githubusercontent.com/${gh.owner}/${gh.repo}/${encodeURIComponent(
        branch
      )}/${file.path}`;
      const fileRes = await fetch(rawUrl, {
        signal: AbortSignal.timeout(8000),
      });
      if (!fileRes.ok) continue;
      const text = await fileRes.text();
      const budget = MAX_CODE_CHARS - totalChars;
      const trimmed =
        text.length > budget
          ? `${text.slice(0, budget)}\n# [...truncated...]`
          : text;
      loadedFiles.push({ path: file.path, content: trimmed });
      totalChars += trimmed.length;
    }

    if (loadedFiles.length === 0) {
      return NextResponse.json(
        {
          error: "Could not download raw Python files from GitHub.",
          code: "GITHUB_ERROR",
        },
        { status: 502 }
      );
    }

    const langInstruction =
      language === "bn"
        ? `Write "repoSummary" and every "explanation" in clear, সহজ বাংলা (Simple Bangla) with key technical identifiers in English parentheses so a STEM student immediately understands how the math maps to PyTorch/Python code.`
        : `Write "repoSummary" and every "explanation" in crisp, clear Academic English.`;

    const systemPrompt = `You are Paper2Hero's Code-to-Paper Bridge Assistant. Given a research paper's methodology summary and Python source files from a GitHub repository, map the paper's key equations, architectural blocks, and algorithmic concepts directly to exact Python classes, functions, and code snippets found in the provided files.
${langInstruction}
Rules:
- Only cite file paths, class/function names, and code snippets that literally appear in the provided repository files.
- Produce 3 to 6 high-value mappings.`;

    const filesBlock = loadedFiles
      .map((f) => `### FILE: ${f.path}\n\`\`\`python\n${f.content}\n\`\`\``)
      .join("\n\n");

    const userPrompt = `Repository: ${gh.owner}/${gh.repo} (branch: ${branch})
Repository Description: ${repoMeta.description ?? "N/A"}

--- PAPER METHODOLOGY CONTEXT ---
${methodologyContext}

--- GITHUB PYTHON FILES ---
${filesBlock}`;

    const mappings = await generateStructuredOutput({
      config: aiConfig,
      schema: CodeMappingResponseSchema,
      schemaName: "CodeMappingResponse",
      systemPrompt,
      userPrompt,
      temperature: 0.2,
    });

    return NextResponse.json({
      repo: {
        owner: gh.owner,
        name: gh.repo,
        branch,
        filesAnalyzed: loadedFiles.map((f) => f.path),
      },
      mappings,
    });
  } catch (err) {
    if (err instanceof AIProviderError) {
      const statusMap: Record<string, number> = {
        OLLAMA_OFFLINE: 503,
        MODEL_NOT_FOUND: 404,
        AUTH_ERROR: 401,
        RATE_LIMIT: 429,
        INVALID_RESPONSE: 502,
        NETWORK_ERROR: 502,
      };
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          provider: err.provider,
          hint: err.hint,
        },
        { status: statusMap[err.code] ?? 500 }
      );
    }

    const message =
      err instanceof Error ? err.message : "Failed to map repository code.";
    return NextResponse.json(
      { error: message, code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}
