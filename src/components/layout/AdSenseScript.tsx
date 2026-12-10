"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site";

const EXCLUDED_PREFIXES = ["/embed", "/privacy-policy", "/terms", "/contact"];

export default function AdSenseScript() {
  const pathname = usePathname();

  useEffect(() => {
    const pubId = siteConfig.adsensePublisherId;
    if (!pubId || pubId === "pub-0000000000000000") return;
    if (!pathname) return;

    const isNoIndex = Boolean(
      document.querySelector('meta[name="robots"][content*="noindex"]')
    );

    const isExcluded =
      EXCLUDED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)) ||
      pathname === "/404" ||
      isNoIndex ||
      document.title.toLowerCase().includes("not found");

    if (isExcluded) return;
    if (document.querySelector('script[data-adsense-loader="true"]')) return;

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-${pubId}`;
    script.crossOrigin = "anonymous";
    script.dataset.adsenseLoader = "true";
    document.head.appendChild(script);
  }, [pathname]);

  return null;
}
