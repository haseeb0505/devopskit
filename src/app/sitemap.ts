import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { toolHref, tools } from "@/config/tools";
import { SIMULATORS, simulatorHref } from "@/config/simulators";
import { BLOG_POSTS, blogHref } from "@/config/blog";
import { POPULAR_MODELS, getFeasibleModelGpuPairs } from "@/lib/calculators/vllmHardware";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const vramModelRoutes = POPULAR_MODELS.map((m) => `/vram/${m.id}`);
  const vramPairRoutes = getFeasibleModelGpuPairs().map(
    ({ model, gpu }) => `/vram/${model.id}/${gpu.id}`
  );

  const routes = [
    "",
    "/simulators",
    ...SIMULATORS.map((s) => simulatorHref(s.slug)),
    "/blog",
    ...BLOG_POSTS.map((p) => blogHref(p.slug)),
    "/reports/2026-llm-cloud-pricing-index",
    "/vram",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms",
    ...tools.map((t) => toolHref(t.slug)),
    ...vramModelRoutes,
    ...vramPairRoutes,
  ];

  const blogUpdatedMap = new Map(BLOG_POSTS.map((p) => [blogHref(p.slug), new Date(p.updatedAt)]));
  const contentUpdated = new Date("2026-12-10");
  const legalUpdated = new Date("2026-12-01");

  return routes.map((route) => ({
    url: `${siteConfig.url}${route}`,
    lastModified:
      blogUpdatedMap.get(route) ??
      (["/about", "/contact", "/privacy-policy", "/terms"].includes(route) ? legalUpdated : contentUpdated),
    changeFrequency: "weekly",
    priority:
      route === ""
        ? 1.0
        : route.startsWith("/tools/") || route.startsWith("/simulators") || route.startsWith("/blog") || route.startsWith("/reports") || route === "/vram"
          ? 0.9
          : route.startsWith("/vram/")
            ? 0.8
            : 0.5,
  }));
}
