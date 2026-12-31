# CloudLedger

## 1. Overview
**CloudLedger** is an interactive cloud architecture, FinOps cost-modeling, elasticity simulation, and 36-month break-even studio built from scratch in **Next.js 15 + TypeScript** with bespoke interactive SVG charts.

- **Author:** `<YOUR_NAME>` (`<YOUR_ROLL_NO>`)
- **Problem:** Problem 2 — Cloud Service-Model, Deployment-Model & Cost Advisor

## 2. Key Features
- **Live two-column Workbench (`/`):** Real-time recalculation as you drag sliders, toggle residency/OS/warm-standby options, or paint hourly load directly on the 24-hour Traffic Composer.
- **3 Interactive Hover Charts (zero external chart dependencies):**
  1. Stacked horizontal **Cost Breakdown** chart (compute vs storage/egress across 9 plans)
  2. **24-Hour Elasticity & Utilization** area/line chart with shortfall zones & hourly tooltip
  3. **36-Month Cumulative TCO Break-Even Curve** (Cloud vs On-Premise vs SaaS) with crossover marker
- **4 Original Workload Archetypes:** *University Portal*, *Quick-Commerce Peak*, *Steady B2B SaaS*, and *Nightly Batch Analytics*.
- **Optional Warm Standby SLA Mode:** Compare standard 1-hour reactive scale-up lag vs pre-warmed 0-hour standby capacity.
- **Scenario Ledger (`/scenarios` & `/scenarios/[id]`):** Save, inspect, compare side-by-side, and **delete** scenarios persisted in Neon Postgres.
- **Report Exports:** One-click **CSV**, **JSON**, and **Print / PDF** output.
- **Transparent Methodology (`/methodology`):** Full NIST matrix, ABES Cloud rate card, and optimization equations.

## 3. Architecture
![CloudLedger Architecture](docs/architecture.svg)
- **Frontend & SSR:** Next.js 15 App Router (TypeScript) hosted on **Render** (Free Web Service, Node 22).
- **Backend API:** TypeScript Route Handlers (`/api/analyze`, `/api/estimate`, `/api/scenarios`, `/api/scenarios/[id]`, `/health`).
- **Database:** **Neon Postgres** (Free tier) via `@neondatabase/serverless` HTTP driver. Automatically creates the `ledger_scenarios` table on first write/read.

## 4. Rate Card & Parameters (`src/data/pricing.ts`)
- Currency: INR (`₹`), Billing month: 30 days / 720 hours
- Target utilization: 70%, Minimum instances: 1, Default scale-up lag: 1 hour
- IaaS VMs: Small `₹4/hr` (100 RPS), Medium `₹8/hr` (200 RPS), Large `₹16/hr` (400 RPS), 40% reserved discount
- PaaS: `₹6/hr` (150 RPS)
- SaaS: `₹150/seat-month` (all-inclusive)
- On-Premise: `₹2,40,000` capex over 36 months + `₹3,000/mo` maintenance (400 RPS cap)
- Storage & egress: `₹2/GB-mo` and `₹5/GB-mo`

## 5. Local Setup
```bash
cd CloudLedger
npm install
cp .env.example .env.local
# Add DATABASE_URL (Neon Postgres) and ROLL_NO if saving scenarios
npm run dev
```

## 6. REST API
- `POST /api/analyze` (and alias `POST /api/estimate`) — returns full `AnalysisReport` JSON (accepts either new field names like `storageGb`/`hourlyRps` or legacy names like `storage`/`traffic`).
- `POST /api/scenarios` — saves a named scenario (`201 { id }`).
- `GET /api/scenarios` — lists saved scenario summaries.
- `GET /api/scenarios/:id` — returns full saved scenario report.
- `DELETE /api/scenarios/:id` — deletes a saved scenario.
- `GET /health` — reports service status and DB connectivity (`connected`, `not_configured`, or `error`).

## 7. Deploy on Render
1. Push your changes to GitHub (`git push origin main`).
2. In **Render → New + → Web Service**, connect this repo and set:
   - **Root Directory:** `CloudLedger`
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `npm run start`
   - **Health Check Path:** `/health`
   - **Instance Type:** `Free`
   *(A reference `render.yaml` is included inside `CloudLedger/`.)*
3. Set `DATABASE_URL` (Neon connection string) and `ROLL_NO` in Render's **Environment** panel.

## 8. Submission Links
- Live URL: TODO
- Health Check: TODO
- GitHub Repo: TODO
- Demo Video: TODO
