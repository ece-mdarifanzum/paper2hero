import { ImageResponse } from "next/og";

export const alt =
  "Paper2Hero — Guided AI Research Paper Assistant (Bangla + English)";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "linear-gradient(135deg, #090d16 0%, #111827 55%, #1e1b4b 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 14,
              background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 24,
              fontWeight: 800,
              color: "#ffffff",
            }}
          >
            P2H
          </div>
          <div style={{ fontSize: 30, fontWeight: 700, color: "#ffffff" }}>
            Paper2Hero
          </div>
          <div
            style={{
              marginLeft: 12,
              padding: "6px 14px",
              borderRadius: 999,
              background: "rgba(99, 102, 241, 0.22)",
              border: "1px solid rgba(129, 140, 248, 0.45)",
              color: "#c7d2fe",
              fontSize: 18,
              fontWeight: 600,
            }}
          >
            Local-First AI • Bangla + English
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 58,
              fontWeight: 800,
              lineHeight: 1.12,
              color: "#ffffff",
            }}
          >
            Turn Any Research Paper Into Clear Mastery
          </div>
          <div
            style={{
              fontSize: 25,
              lineHeight: 1.4,
              color: "#cbd5e1",
              maxWidth: 980,
            }}
          >
            Guided 3-Pass Reader, 4-Question Lock, Auto Overleaf LaTeX Matrix,
            and Paper-to-GitHub Code Mapper powered by Ollama, LM Studio, or
            BYOK Cloud APIs.
          </div>
        </div>

        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          {[
            "3-Pass Guided Reader",
            "5-Term Bangla Glossary",
            "LaTeX / CSV Export",
            "GitHub Code Mapper",
          ].map((tag) => (
            <div
              key={tag}
              style={{
                padding: "10px 18px",
                borderRadius: 12,
                background: "rgba(30, 41, 59, 0.9)",
                border: "1px solid rgba(71, 85, 105, 0.7)",
                color: "#e2e8f0",
                fontSize: 18,
                fontWeight: 600,
              }}
            >
              {tag}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
