import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { toolHref, tools } from "@/config/tools";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms",
    ...tools.map((t) => toolHref(t.slug)),
  ];

  return routes.map((route) => ({
    url: `${siteConfig.url}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: route === "" ? 1.0 : route.startsWith("/tools/") ? 0.9 : 0.5,
  }));
}
