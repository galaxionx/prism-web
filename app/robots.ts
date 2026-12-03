import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/siteConfig";

export default function robots(): MetadataRoute.Robots {
  const publicPaths = [
    "/",
    "/dashboard",
    "/science",
    "/about",
    "/privacy",
    "/terms",
    "/cookies",
  ];
  return {
    rules: [
      {
        userAgent: "*",
        allow: publicPaths,
        disallow: ["/api/", "/_next/"],
      },
      {
        userAgent: ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"],
        allow: publicPaths.filter((p) => p !== "/dashboard"),
        disallow: ["/api/", "/_next/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
