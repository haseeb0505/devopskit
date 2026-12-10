export interface SiteConfig {
  name: string;
  shortName: string;
  description: string;
  url: string;
  domain: string;
  contactEmail: string;
  adsensePublisherId: string;
  cloudflareAnalyticsToken: string;
}

export const siteConfig: SiteConfig = {
  name: "DevOpsKit — Cloud FinOps & AI Developer Calculators",
  shortName: "DevOpsKit",
  description:
    "18 free, fast, 100% client-side Cloud FinOps, AI API pricing, and developer calculators. Zero backend, zero login, and zero server-side storage of your inputs.",
  url: "https://devopskit.tools",
  domain: "devopskit.tools",
  contactEmail: "contact@devopskit.tools",
  adsensePublisherId: "pub-0000000000000000", // Update with your AdSense Publisher ID
  cloudflareAnalyticsToken: process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN ?? "",
};
