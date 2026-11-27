import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Paper2Hero — Guided AI Research Paper Assistant",
    short_name: "Paper2Hero",
    description:
      "Local-first AI research paper reading assistant for STEM students and researchers with Bangla + English support, 3-Pass Reader, LaTeX Matrix, and GitHub Code Mapper.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#4f46e5",
    icons: [
      {
        src: "/icon",
        sizes: "32x32",
        type: "image/png",
      },
    ],
  };
}
