import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { toolHref, tools } from "@/config/tools";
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
    "/simulators/llm-kv-cache-batching",
    "/simulators/aws-nat-gateway-flow",
    "/simulators/k8s-autoscaling",
    "/simulators/serverless-concurrency",
    "/simulators/rate-limiter-retry-storm",
    "/vram",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms",
    ...tools.map((t) => toolHref(t.slug)),
    ...vramModelRoutes,
    ...vramPairRoutes,
  ];

  return routes.map((route) => ({
    url: `${siteConfig.url}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority:
      route === ""
        ? 1.0
        : route.startsWith("/tools/") || route.startsWith("/simulators") || route === "/vram"
          ? 0.9
          : route.startsWith("/vram/")
            ? 0.8
            : 0.5,
  }));
}
