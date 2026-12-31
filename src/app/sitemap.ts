import type { MetadataRoute } from "next";
import { SPECIALTY_PAGES } from "@/lib/specialties";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://mednoviai.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPaths = [
    { path: "", priority: 1 },
    { path: "/doctors", priority: 0.9 },
    { path: "/chat", priority: 0.8 },
    { path: "/signup", priority: 0.6 },
    { path: "/login", priority: 0.5 },
    { path: "/privacy", priority: 0.3 },
    { path: "/terms", priority: 0.3 },
  ];
  return [
    ...staticPaths.map(({ path, priority }) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: "weekly" as const,
      priority,
    })),
    ...SPECIALTY_PAGES.map((page) => ({
      url: `${SITE_URL}/specialties/${page.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
