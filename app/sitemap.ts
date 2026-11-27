import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://paper2hero.vercel.app";

  return [
    {
      url: baseUrl,
      lastModified: new Date("2026-11-27"),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
