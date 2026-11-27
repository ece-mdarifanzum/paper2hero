"use client";

import React, { useRef } from "react";
import { ExternalLink, FileText, Upload } from "lucide-react";
import { Button } from "./ui/button";

interface PdfViewerPaneProps {
  title: string;
  fileName: string;
  pdfUrl?: string;
  modalOpen?: boolean;
  onAttachLocalPdf: (file: File) => void;
}

export function PdfViewerPane({
  title,
  fileName,
  pdfUrl,
  modalOpen = false,
  onAttachLocalPdf,
}: PdfViewerPaneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span
            className="text-xs font-medium text-foreground truncate"
            title={fileName || title}
          >
            {fileName || title}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onAttachLocalPdf(f);
            }}
          />
          {pdfUrl ? (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors"
            >
              <ExternalLink className="h-3 w-3" />
              Open PDF
            </a>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="h-7 px-2.5 text-[11px]"
            >
              <Upload className="h-3 w-3" />
              Attach PDF
            </Button>
          )}
        </div>
      </div>

      {/* Viewer */}
      <div className="relative flex-1 bg-slate-100 dark:bg-slate-950 min-h-[420px]">
        {pdfUrl && !modalOpen ? (
          <iframe
            src={`${pdfUrl}#view=FitH`}
            title={title}
            className="h-full w-full border-0"
          />
        ) : pdfUrl && modalOpen ? (
          <div className="flex h-full items-center justify-center p-8 text-xs text-muted-foreground">
            PDF paused while modal is open...
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
              <FileText className="h-6 w-6" />
            </div>
            <div className="max-w-xs space-y-1.5">
              <p className="text-sm font-semibold text-foreground">
                Saved Analysis Restored
              </p>
              <p className="text-xs text-muted-foreground">
                Your 3-Pass notes and 4-Question answers are loaded from browser storage. Re-attach the PDF file to preview pages side-by-side without re-running AI.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              Re-attach {fileName}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
