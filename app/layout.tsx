import type { Metadata, Viewport } from "next";
import { Hind_Siliguri, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  variable: "--font-hind-siliguri",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://paper2hero.vercel.app";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#090d16" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Paper2Hero",
  title: {
    default:
      "Paper2Hero — Guided AI Research Paper Assistant (সহজ বাংলা + English)",
    template: "%s | Paper2Hero",
  },
  description:
    "Local-first AI research paper reading assistant for STEM students and non-native English researchers with first-class Bangla support, 3-Pass guided workflow, 4-Question Lock, Overleaf LaTeX Literature Matrix, and GitHub Code Mapper. Runs free via Ollama or LM Studio, or BYOK Gemini/OpenAI.",
  keywords: [
    "Paper2Hero",
    "AI research paper assistant",
    "Bangla research paper reader",
    "সহজ বাংলা রিসার্চ পেপার",
    "STEM paper summary",
    "Keshav 3-pass reading method",
    "Ollama research assistant",
    "LM Studio PDF analyzer",
    "literature review matrix LaTeX export",
    "GitHub paper to code mapper",
    "Google Gemini BYOK",
  ],
  authors: [{ name: "Paper2Hero" }],
  creator: "Paper2Hero",
  publisher: "Paper2Hero",
  category: "Education & Research",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: ["bn_BD"],
    url: "/",
    siteName: "Paper2Hero",
    title:
      "Paper2Hero — Guided AI Research Paper Assistant (Bangla + Academic English)",
    description:
      "Turn any STEM research paper PDF into a 3-Pass reading guide, 5-term Bangla glossary, Overleaf LaTeX matrix, and GitHub code mapping—100% free locally with Ollama/LM Studio or BYOK Cloud APIs.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Paper2Hero — Guided AI Research Paper Assistant",
    description:
      "Guided 3-Pass STEM research paper reader in Simple Bangla & Academic English with local AI (Ollama/LM Studio), LaTeX Matrix export, and GitHub Code Mapper.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Paper2Hero",
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web, Windows, macOS, Linux",
  inLanguage: ["en", "bn"],
  url: siteUrl,
  description:
    "Guided AI Research Paper Assistant for STEM students and researchers featuring Keshav's 3-Pass Reading Method, Simple Bangla and Academic English explanations, 4-Question Lock, Literature Matrix LaTeX/CSV export, and Paper-to-GitHub Code Mapper.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  featureList: [
    "Local-first AI via Ollama and LM Studio with automatic model detection",
    "Bring Your Own Key (BYOK) support for Google Gemini and OpenAI-compatible APIs",
    "Split-screen PDF viewer and Guided 3-Pass Reader in Simple Bangla and Academic English",
    "Active 4-Question Lock mastery tracker",
    "Auto-synced Literature Review Matrix with Overleaf LaTeX, Markdown, and CSV export",
    "GitHub repository Python model mapper for research equations",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${hindSiliguri.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-indigo-500/20 selection:text-indigo-700 dark:selection:text-indigo-300">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
