#!/usr/bin/env node
/**
 * Submits all URLs from https://devopskit.tools/sitemap.xml to IndexNow
 * (instant indexing for Bing, DuckDuckGo, Yandex, Naver, Seznam & AI search crawlers).
 *
 * Usage:
 *   npm run indexnow
 *   node scripts/submit-indexnow.mjs --dry-run
 */

import fs from "node:fs";
import path from "node:path";

const HOST = "devopskit.tools";
const SITE_URL = `https://${HOST}`;
const KEY = "7a9f4c2e8b1d6a3f9c0e5b4d2a8f1e6c";
const KEY_LOCATION = `${SITE_URL}/${KEY}.txt`;
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

const isDryRun = process.argv.includes("--dry-run");

function extractUrls(xml) {
  const matches = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)];
  return matches.map((m) => m[1].trim()).filter((u) => u.startsWith(SITE_URL));
}

async function loadSitemapUrls() {
  try {
    const res = await fetch(`${SITE_URL}/sitemap.xml`, {
      headers: { "user-agent": "DevOpsKit-IndexNow/1.0" },
    });
    if (res.ok) {
      const xml = await res.text();
      const urls = extractUrls(xml);
      if (urls.length > 0) {
        console.log(`Loaded ${urls.length} URLs from live ${SITE_URL}/sitemap.xml`);
        return urls;
      }
    }
  } catch {
    // Fall back to local static export if offline or in dry-run
  }

  const localPath = path.resolve(process.cwd(), "out/sitemap.xml");
  if (fs.existsSync(localPath)) {
    const xml = fs.readFileSync(localPath, "utf8");
    const urls = extractUrls(xml);
    console.log(`Loaded ${urls.length} URLs from local ${localPath}`);
    return urls;
  }

  throw new Error("Could not load sitemap.xml from live site or local out/sitemap.xml");
}

async function main() {
  const urlList = await loadSitemapUrls();
  if (urlList.length === 0) {
    throw new Error("No valid URLs found in sitemap.xml");
  }

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  };

  if (isDryRun) {
    console.log("Dry run — would POST to", INDEXNOW_ENDPOINT);
    console.log("Key location:", KEY_LOCATION);
    console.log("Total URLs:", urlList.length);
    console.log("Sample URLs:", urlList.slice(0, 5));
    return;
  }

  // Confirm key file is live before pinging IndexNow
  const keyCheck = await fetch(KEY_LOCATION);
  if (!keyCheck.ok) {
    throw new Error(
      `IndexNow key file not reachable yet at ${KEY_LOCATION} (HTTP ${keyCheck.status}). Wait for Cloudflare Pages deploy to finish and retry.`
    );
  }
  const keyText = (await keyCheck.text()).trim();
  if (keyText !== KEY) {
    throw new Error(`IndexNow key mismatch at ${KEY_LOCATION}`);
  }

  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });

  if (res.status === 200 || res.status === 202) {
    console.log(`✅ IndexNow accepted ${urlList.length} URLs (HTTP ${res.status}).`);
    return;
  }

  const body = await res.text();
  throw new Error(`IndexNow submission failed (HTTP ${res.status}): ${body}`);
}

main().catch((err) => {
  console.error("❌", err.message);
  process.exit(1);
});
