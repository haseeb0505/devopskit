# DevOpsKit — Living Growth Roadmap, Simulators & Launch Hub

> **Rule for AI agents:** Keep this file up to date whenever features ship, launches go live, or the user mentions a new idea/request while working on another task (log mid-task ideas in the **Inbox / Ideas Backlog** section below so nothing is forgotten).

**Last updated:** 2026-12-10
> **Complete Research & Audit Report:** See `docs/SEO_GEO_MONETIZATION_MASTER_REPORT.md` for full 2025–2026 Google/GEO research, Reddit case studies, competitor teardowns, 8 live codebase SEO bugs to fix (P0), and highest-ROI monetization math.

---

## 1. Completed Milestones

- [x] **Phase 0 (GSC Quick Wins):**
  - Standalone `/tools/aws-lambda-pricing-calculator` (x86 vs Arm64 tiers, free tier, ephemeral `/tmp`) + two-way links with Cloud Run vs Lambda.
  - Consolidated Kubernetes bin packing (`/tools/k8s-node-bin-packing` canonical vs `/tools/k8s-karpenter-bin-packing-simulator` differentiated).
  - Expanded `/tools/prompt-caching-calculator` (7-model matrix, TTLs, write surcharges, breakeven math).
  - Upgraded `/tools/cloud-egress-cost-calculator` (AWS vs GCP vs Azure title + 1 TB–100 TB comparison).
  - Stripped duplicate auto-generated boilerplate across 12 tool pages.
  - Unified tool registry (`src/config/tools.ts`) + `RelatedTools` internal link block + verified Cloudflare Web Analytics Automatic Setup.
- [x] **Phase 1 (`/vram` Programmatic SEO — 106 static pages):**
  - 12 current open-weight models (Qwen3 8B/14B/30B-A3B/32B/235B-A22B, gpt-oss 20B/120B, Mistral Small 3 24B, Gemma 3 27B, Llama 3.3 70B, Llama 4 Scout, DeepSeek R1/V3 MLA) × 8 GPUs (RTX 4090/5090, L40S, A100, H100, H200, B200, MI300X).
  - `/vram` directory + 12 `/vram/[model]` hubs + 93 feasible `/vram/[model]/[gpu]` detail pages.
- [x] **Embeddable Widgets System:**
  - Chromeless, ad-free `/embed/[slug]` routes (`noindex, follow`) + 1-click `"Embed"` iframe snippet with DevOpsKit credit link.
- [x] **Design Unification Pass:**
  - Clean Light Editorial aesthetic (Stripe/Vercel light) + dark interactive simulator canvases.
  - Simplified 4-link `Navbar` + mobile drawer; unified `HomeCatalog` with instant search + category filter pills + 3-column grid featuring all 8 simulators, 18 calculators, and `/vram` spotlight; unified `ToolSidebar` (with Simulators section) and `ToolShell` headers.
- [x] **IndexNow Instant Indexing:**
  - Hosted verification key (`public/7a9f4c2e8b1d6a3f9c0e5b4d2a8f1e6c.txt`), `npm run indexnow` batch submission script (`scripts/submit-indexnow.mjs`), and auto-ping GitHub Action (`.github/workflows/indexnow.yml`) on every deploy to `main`.

---

## 2. Interactive FinOps & AI Infra Simulators (8-Simulator Suite)

**Design standard:** Dark-canvas interactive stage by default + ☀️/🌙 canvas toggle, animated packets/blocks, a **Chaos button**, a **"Try this"** guided experiments card, live **`$/mo` or `$/1M tokens`** bill meter, zero new npm dependencies, pure-TS unit-tested engine, and full static HTML guide + FAQs.

| # | Simulator | Route | Status | Live Bill Moat | Paired Calculator | Launch Channel |
|---|---|---|---|---|---|---|
| 1 | **LLM Continuous Batching & KV Cache** | `/simulators/llm-kv-cache-batching` | **Live — 3D/2D Cockpit** (`/vram` deep links) | `$/1M output tokens` | vLLM Profiler + `/vram` | `r/LocalLLaMA`, X |
| 2 | **AWS NAT Gateway & VPC Egress Flow** | `/simulators/aws-nat-gateway-flow` | **Live — 3D/2D Cockpit** (embeddable) | Live `$/mo` egress leak | NAT Gateway Auditor | `r/aws`, Dev.to |
| 3 | **Kubernetes Autoscaling (Karpenter vs CA)** | `/simulators/k8s-autoscaling` | **Live — 3D/2D Cockpit** (side-by-side race) | `$/mo` & idle waste | K8s Bin Packing + Karpenter | `r/kubernetes`, `r/devops` |
| 4 | **Serverless Concurrency (Lambda vs Cloud Run)** | `/simulators/serverless-concurrency` | **Live — 3D/2D Cockpit** (cold starts + 3D towers) | Live `$/mo` during spikes | Lambda + Cloud Run calc | `r/aws`, `r/googlecloud` |
| 5 | **Prompt Caching & Prefix Invalidation** | `/simulators/prompt-caching-prefix` | **Live — 3D/2D Cockpit** (TTL + prefix-bust bug) | `$/1M input & TTFT` | Prompt Caching + GPT-4o vs Claude | `r/LocalLLaMA`, X |
| 6 | **CDN & Cloud Egress Flow** | `/simulators/cdn-cloud-egress-flow` | **Live — 3D/2D Cockpit** (cache purge stampede) | Live `$/mo` egress bill | Cloud Egress calc | `r/devops`, Show HN |
| 7 | **API Rate Limiter & Retry Storm** | `/simulators/rate-limiter-retry-storm` | **Live — 3D/2D Cockpit** (3D bucket + storm loop) | Wasted 429 API GW `$` | Rate Limit calc | `r/programming`, Show HN |
| 8 | **Multi-AZ Load Balancing & Cross-AZ Tax** | `/simulators/multi-az-load-balancing` | **Live — 3D/2D Cockpit** (server crash + failover) | Hidden `$0.02/GB` tax | NAT + Egress calcs | `r/aws`, `r/devops` |

---

## 3. Launch Tracker & Ready-to-Post Copy

### Current Snapshot (2026-12-10)
- **166 static pages live** (143 indexable in `sitemap.xml`: 18 calculators, 106 `/vram` model×GPU guides, **8 live 3D/2D simulators**, 17 ad-free `/embed/*` widgets, **`/blog` + 3 FinOps deep-dive articles with bespoke 16:9 hero art**, **`/reports/2026-llm-cloud-pricing-index`** citation report + `/data/pricing.json` CC BY 4.0 dataset, GEO atomic answer boxes + primary vendor citations on top 6 calculators, site-wide `og:image`, and IndexNow auto-ping).
- **36/36 unit tests passing**, clean editorial light UI + dark/light 3D/2D isometric flagship cockpit across all 8 simulators.

### Master 6-Week Execution Plan

| Week | Coding Focus (AI) | Distribution & SEO Focus (You) |
|---|---|---|
| **Week 1 (Now)** | Roll out **3D/2D Isometric Cockpit** (`isoCanvas` + `TelemetryChart` + `EventLog`) to Simulators #2 (NAT Gateway) & #3 (K8s Autoscaling) | Re-submit `sitemap.xml` in GSC; **Wave 1 Launch:** post Simulator #1 (3D KV Cache) + `/vram` on `r/LocalLLaMA` & X with a 15s screen recording |
| **Week 2** | Roll out **3D/2D Cockpit** to Simulators #4 (Serverless) & #5 (Rate Limiter); build **`/blog`** with first 3 simulator-embedded FinOps deep-dives | **Wave 2 Launch:** post Simulator #2 (NAT Gateway 3D VPC) on `r/aws` & X; cross-post Blog #1 to Dev.to/Hashnode with `canonical_url` |
| **Week 3** | Build Simulators **#6 (Prompt Caching & Prefix Invalidation)** and **#7 (CDN & Cloud Egress Flow)** directly on the 3D/2D cockpit | **Wave 3 Launch:** **Show HN** (*"Show HN: Interactive Cloud & AI FinOps simulators — simulate the system, see the live bill"*); cross-post Blog #2 |
| **Week 4** | Build Simulator **#8 (Multi-AZ Load Balancing & Cross-AZ Tax)** + finish Blog #3; verify privacy/about/terms pages for AdSense | **Wave 4 Launch:** `r/kubernetes` & `r/devops` (Karpenter vs CA 3D simulator); **Apply for Google AdSense** (160+ quality pages + blog live) |
| **Weeks 5–6** | GSC "striking distance" pass (expand pages ranking pos 8–25); automated GitHub Actions pricing sync (`.github/workflows/pricing-sync.yml`); Q1 2027 Cloud & LLM Pricing Index link-magnet | Submit to DevOps Weekly, KubeWeekly, TLDR DevOps newsletters; submit `awesome-selfhosted` PR; monitor GSC queries weekly |

### GSC & Indexing Checklist
- [ ] Re-submit `sitemap.xml` in Google Search Console (after Phase 0 + Phase 1 + Simulators deploy)
- [ ] Request indexing for `/tools/aws-lambda-pricing-calculator`
- [ ] Request indexing for `/simulators/llm-kv-cache-batching` and `/vram`
- [ ] Request indexing for `/simulators/aws-nat-gateway-flow`, `/simulators/k8s-autoscaling`, `/simulators/serverless-concurrency`, and `/simulators/rate-limiter-retry-storm`

### Weekly Launch Calendar
> **Full ready-to-paste copy (Reddit, X thread, Show HN, 15s demo script & Dev.to canonical cross-post):** see `docs/LAUNCH_KIT_WAVE1.md`.
- [ ] **Wave 1 (`r/LocalLLaMA` + X):** LLM Continuous Batching & KV Cache Simulator + 12×8 `/vram` Guides
- [ ] **Wave 2 (`r/aws` + X):** AWS NAT Gateway & VPC Egress Packet-Flow Simulator + Auditor
- [ ] **Wave 3 (Show HN):** DevOpsKit Interactive FinOps Simulators ("Simulate the system, then see the bill")
- [ ] **Wave 4 (`r/kubernetes` / `r/devops`):** K8s Autoscaling Simulator (Karpenter vs Cluster Autoscaler)
- [ ] **Week 4 Milestone:** Apply for **Google AdSense** (150+ quality static pages live; keep `/embed/*` permanently ad-free)

### Ready-to-Paste Post: `r/LocalLLaMA` (Wave 1)
**Title:** `I built an interactive vLLM PagedAttention & continuous batching simulator that shows KV cache evictions + live $/1M output tokens (plus 12×8 VRAM tables for Qwen3, Llama 4, DeepSeek R1, gpt-oss)`

**Body:**
> After getting great feedback here on the vLLM VRAM profiler last month, I wanted something that actually *shows* why batching and KV cache sizing make or break self-hosted economics.
>
> **Simulator:** https://devopskit.tools/simulators/llm-kv-cache-batching
> **12×8 VRAM Directory:** https://devopskit.tools/vram
>
> - 96-block PagedAttention GPU VRAM map (weights, active KV blocks, amber static-batching waste, free KV pool)
> - Continuous vs. Static batching toggle + `+12 Spike` chaos button + KV Cache Eviction Storm preset
> - Active-parameter MoE throughput + DeepSeek MLA compressed KV math
> - 100% client-side, no login, embeddable in blogs/docs. Feedback welcome!

### Ready-to-Paste Post: X / Twitter (Wave 1)
> **Tweet 1:** Why does self-hosting an LLM cost $13.80/1M tokens at batch=1 and drop to ~$1.30/1M at batch=14 — until KV cache fills up and preemptions wreck latency? Built an interactive vLLM PagedAttention & continuous batching simulator with live $/1M output tokens: https://devopskit.tools/simulators/llm-kv-cache-batching
>
> **Tweet 2 (reply):** Also shipped 100+ static VRAM sizing pages for 12 open-weight models (Qwen3, Llama 4 Scout, DeepSeek R1 MLA, Gemma 3, gpt-oss) × 8 GPUs (RTX 5090, H100, H200, B200, MI300X) with FP16/FP8/INT4/GGUF Q4 tables + `vllm serve` flags: https://devopskit.tools/vram

### Ready-to-Paste Post: `r/aws` (Wave 2 — after Simulator #2 deploys)
**Title:** `I built an interactive AWS NAT Gateway packet-flow simulator so you can watch S3 backups & cross-AZ traffic burn $/mo in real time (and see the S3 Gateway Endpoint fix)`

**Body:**
> Most AWS teams only discover NAT Gateway traps ($0.045/GB data processing + $32/mo per AZ + $0.02/GB cross-AZ) when the monthly bill arrives.
>
> I built a free browser simulator where you can watch packets flow from Private Subnets → NAT Gateway → S3/ECR/Internet with a live `$/month` counter, then toggle **S3 Gateway Endpoint** ($0/GB) or **fck-nat** to watch the bill drop immediately:
>
> **Packet-Flow Simulator:** https://devopskit.tools/simulators/aws-nat-gateway-flow
> **Full Cost Auditor + Terraform Generator:** https://devopskit.tools/tools/aws-nat-gateway-cost-auditor
>
> 100% client-side, no AWS credentials needed. Curious what other hidden AWS networking bills trip people up most?

### Ready-to-Paste Post: `r/kubernetes` / `r/devops` (Wave 4)
**Title:** `I built a side-by-side Kubernetes autoscaling simulator so you can watch Karpenter race Cluster Autoscaler under pod spikes & traffic drops (with live $/mo EC2 cost)`

**Body:**
> Explaining *why* Karpenter cuts EKS bills by 40–60% over Cluster Autoscaler is way easier when you can watch both clusters react to the same traffic spike side-by-side.
>
> **Live Simulator:** https://devopskit.tools/simulators/k8s-autoscaling
>
> Hit **+25 Pod Spike** to watch Karpenter clear pending pods in ~35s with right-sized Graviton/Spot nodes while CA waits on static `m6i.2xlarge` ASGs — then hit **Drop Load (-70%)** to watch Karpenter consolidate empty nodes while CA keeps burning $/hr during its 10-min cooldown.
>
> Also linked to our static [K8s Bin Packing Calculator](https://devopskit.tools/tools/k8s-node-bin-packing) if you need exact pods-per-node math. 100% client-side, embeddable in docs. Feedback welcome!

---

## 4. Inbox / Ideas Backlog & Senior SEO/GEO Future Plan
*(Capture any mid-task ideas or user requests here so nothing gets lost.)*

### Completed SEO/GEO Upgrades (2026-12-10)
- [x] **Deep SEO/GEO Audit & Master Report:** Audited all 143 built HTML files and documented 8 concrete P0 fixes + Reddit feature gaps + Highest-ROI monetization math in `docs/SEO_GEO_MONETIZATION_MASTER_REPORT.md`.
- [x] **P0 Technical Audit Fix (Part 1):** Published `public/data/pricing.json` (fixing 404 in `Dataset` JSON-LD across all 18 calculators) + added site-wide default `og:image` (`public/og-default.jpg`) in `layout.tsx` and `seo.ts` + added explicit canonicals on `/`, `/about`, `/contact`, `/privacy-policy`, `/terms`.
- [x] **P0 Technical Audit Fix (Part 2 — All 8 Bugs Fixed):**
  - Removed double `| DevOpsKit | DevOpsKit` titles (`blog/[slug]/page.tsx`, `reports/2026-llm-cloud-pricing-index/page.tsx`) & trimmed all titles ≤ 64 chars across all 143 indexable pages.
  - Commented out dummy `pub-0000000000000000` in `public/ads.txt`.
  - Replaced `lastModified: new Date()` with real static dates in `src/app/sitemap.ts`.
  - Added `og:image` + Twitter cards across all `/vram/*` and simulator pages.
  - Added `public/_headers` (Cloudflare edge caching + security headers), compressed blog hero & OG JPGs from 560–757 KB down to ~147–199 KB + added `fetchPriority="high"` & explicit `width`/`height`, and added `BreadcrumbList` JSON-LD to `seo.ts`, all 8 simulators, `/blog/[slug]`, and `/reports/2026-llm-cloud-pricing-index`.
- [x] **P2 Citation Magnet Report:** Built `/reports/2026-llm-cloud-pricing-index` with 4 verified 2026 benchmark tables, downloadable CC BY 4.0 JSON dataset, primary vendor source links, and `Article` + `Dataset` + `FAQPage` JSON-LD.
- [x] **P3 GEO Atomic Answer Blocks:** Added `GeoAnswerBox` (45–60 word direct answers, exact formulas, `"Rates verified: Dec 2026"` badge, and official AWS/GCP/Anthropic/OpenAI/vLLM primary citations) to the top 6 highest-impression calculators.
- [x] **Engineering Blog (`/blog`):** Live with first 3 simulator-embedded FinOps deep dives + bespoke 16:9 dark isometric hero images.
- [x] **IndexNow Instant Indexing:** Live key file + `npm run indexnow` + `.github/workflows/indexnow.yml` auto-ping on every deploy.

### Upcoming Priority Queue (P1, P4, P5)
- [ ] **P1 — Entity Mentions, F5Bot & Curated Dev Newsletters (Immediate Distribution):**
  - Submit DevOpsKit's 8 interactive 3D/2D simulators to free curated newsletters: **Console.dev** (`console.dev/submit`), **TLDR DevOps / TLDR AI**, **DevOps Weekly**, **KubeWeekly** (CNCF), and **Bytes.dev**.
  - Set up free **F5Bot** keyword alerts (`"NAT gateway bill"`, `"how much VRAM"`, `"Lambda vs Cloud Run"`, `"vLLM OOM"`, `"AWS egress cost"`) on Reddit/HN.
  - Execute Wave 1 (`r/LocalLLaMA` + X + Dev.to canonical), Wave 2 (`r/aws`), Wave 3 (`Show HN`), Wave 4 (`r/kubernetes`).
- [ ] **P2 — Reddit-Requested Calculator Gaps & Blog #4–#12:**
  - Add **Local GPU Buy + Electricity (`$/kWh`) vs. Cloud Rent vs. API Breakeven** tab inside `vllm-gpu-hardware-profiler`.
  - Add **Unit Economics Mode (`$/1,000 tasks`)** & **Retry/Failure Rate %** multiplier to `ai-agent-cost-estimator`.
  - Build **CloudWatch Logs (`$0.50/GB`) & Datadog Observability Egress Calculator**.
  - Publish Blog #4–#12 to pass the 10–15 article AdSense editorial gate.
- [ ] **P4 — Product-Led Backlinks (Embeds + Open-Source Companion CLI):**
  - Reach out to 10–15 Dev.to / Hashnode / Substack cloud authors who wrote about AWS NAT Gateway, vLLM, or Lambda pricing and offer free ad-free `/embed/*` 3D simulator iframes (earns permanent dofollow backlinks).
  - Release a lightweight open-source GitHub CLI companion (e.g., `npx devopskit-vram Qwen3-32B`) linking back to `devopskit.tools/vram` to build GitHub stars and `"devopskit"` brand searches.
- [ ] **P5 — Second pSEO Cluster (`/compare/*`) + Blog #4–#6 + Day-30 GSC Striking-Distance Loop:**
  - Wait until `/vram` (106 pages) indexes cleanly in GSC first.
  - Build `/compare/*` top 15 LLM Model-vs-Model cost comparison pages (e.g., `gpt-4o-vs-gemini-2-5-flash`, `claude-3-7-vs-deepseek-r1`, `self-hosted-qwen3-vs-gpt-4o`) with interactive crossover charts.
  - Publish Blog Articles #4–#6 (Prompt Caching Timestamp Bug, Cloudflare R2 vs S3 Egress Purge Stampede, Karpenter vs CA Bin-Packing) with bespoke 16:9 hero art.
  - At Day 30, export GSC queries ranking positions **5–20** and expand those exact pages with targeted H2s + atomic answer blocks to climb into top 3.
  - Note: Skip `llms.txt` chasing (300k-domain SE Ranking study proved zero measurable AI search lift).

---

## 5. Monetization & AdSense Readiness Playbook

### Google AdSense Pre-Flight Gate (Avoid "Low Value Content" Rejections)
> **Rule:** Do NOT apply for AdSense until all 3 gates below are met (applying early on a tool site with near-zero traffic triggers repeated automated rejections).
- [ ] **Editorial Depth:** Publish **10–15 deep FinOps/AI engineering articles** in `/blog` (currently 3 live) so the editorial-to-programmatic ratio looks unmistakably like an engineering publication rather than a thin calculator site.
- [ ] **Organic Traffic Baseline:** Wait for steady daily Google search visits (~50–100+ visits/day in GSC + Cloudflare Web Analytics, typically 4–8 weeks post-launch & indexing).
- [ ] **Compliance Hygiene:** Keep `/embed/*` permanently `noindex` and ad-free (done); verify `/about`, `/contact`, `/privacy-policy`, `/terms`, and `public/ads.txt` are live before applying.

### Higher-ROI Developer Monetization Tracks (Alongside or Instead of AdSense)
Because 40–60% of engineers use ad-blockers and dev-tool AdSense RPM averages \$3–\$10:
- [ ] **Dev-Native Privacy-First Ad Networks:** Apply to **EthicalAds** (`ethicalads.io`, zero-cookie, built for DevOps/dev docs) and **Carbon Ads** (`carbonads.net`, clean single-ad unit, 2–4× higher RPM than AdSense) once monthly traffic scales.
- [ ] **Cloud & GPU Affiliate Links (Zero Approval Gate):** Add transparent, contextual *"Rent this GPU on RunPod / Vast.ai / DigitalOcean"* CTAs on the 106 `/vram` pages and `/tools/vllm-gpu-hardware-profiler` (with clear affiliate disclosure in footer/privacy policy). 5 GPU referrals can out-earn 5,000+ AdSense impressions.
