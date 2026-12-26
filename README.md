# CloudWise — Service-Model and Cost Advisor

## 1. Project Overview
- **Project Name:** CloudWise
- **Student Name:** Akshansh Yadav
- **Roll Number:** 2500321540012
- **Problem Chosen:** Problem 2 · CloudWise
- **Summary:** Cloud service-model, deployment, cost-comparison, and elasticity simulator using ABES Cloud fictional rates.

## 2. System Parameters
All system parameters and rate card constants live in a single file: **`lib/config.ts`**.

| Parameter | Value |
|---|---|
| Target utilisation | 70% per instance |
| Minimum instances | 1, at every hour |
| Scale-up delay | 1 hour |
| Billing month | 30 days (720 hours) |
| IaaS VM Small / Medium / Large | ₹4 (100 req/s) / ₹8 (200 req/s) / ₹16 (400 req/s) per hr |
| Reserved IaaS | 40% off, charged for all 720 hours/month |
| PaaS app instance | ₹6/hr (150 req/s) |
| SaaS subscription | ₹150/user/month (unlimited) |
| On-premise server (= VM Large) | ₹2,40,000 over 36 months + ₹3,000/month upkeep (400 req/s) |
| Storage / Data transfer out | ₹2/GB-month / ₹5/GB |

## 3. Technical Architecture
![Architecture Diagram](cloudwise-architecture.png)

| Layer | Service | Service Model | Why |
|---|---|---|---|
| Frontend (UI) | Vercel Hobby (Next.js App Router) | PaaS | Zero-config Git deployments, global CDN, free tier |
| Backend (API) | Vercel Serverless Functions (Next.js API Routes) | PaaS / FaaS | Stateless, auto-scaling, no sleeping container delay |
| Database | Neon Free Postgres (or Supabase Free Postgres) | SaaS / DBaaS | Managed Postgres storing saved scenarios persistently |
| Code Repository | GitHub Public Repository | SaaS | Version control and automated deployment trigger |

## 4. Proof of Zero Cost
- **Vercel Hobby:** Free personal/non-commercial plan (no credit/debit card entered).
- **Neon Free Postgres:** Free tier, 1 GB storage, 100 compute-hours (no credit/debit card entered).
- **GitHub:** Free public repository.
- *Confirmation:* No credit or debit card was entered on any platform, and no paid or pay-as-you-go plan was started.

## 5. Scaling to 800 Users
If all 800 ABES students access CloudWise simultaneously:
- **What fails first:** Database connection pooling on Neon Free (cold starts / max concurrent connections during bursts of scenario saves) and compute-hour throttling if every page load hits the DB.
- **How elasticity handles it:**
  - The main calculator (`lib/calculator.ts`) runs purely client-side and via stateless Vercel serverless functions, which scale out automatically across concurrent requests.
  - Database queries use a pooled connection (`DATABASE_URL` with Neon pooler / `pg` `max: 5` per lambda). Adding Redis caching or PgBouncer would further smooth concurrent reads.

## 6. Setup and API

### Run Locally
```bash
npm install
cp .env.example .env.local
# Fill DATABASE_URL and ROLL_NO in .env.local
npm run dev
```

### Environment Variables (`.env.example`)
- `DATABASE_URL` — Postgres connection string (Neon or Supabase)
- `ROLL_NO` — Your ABES University roll number

### API Endpoints
- `GET /health` (alias: `GET /api/health`) — Returns `{ "roll_no": "...", "problem": 2, "commit": "..." }`
- `POST /api/estimate` — Accepts workload JSON (`name`, `users`, `trafficCurve` [24 numbers], `storageGb`, `dataOutGb`, `osControlNeeded`, `dataOnCampus`, `vmSize`) and returns full cost breakdown, recommendation, elasticity curve, mixed plan, and break-even series.
- `GET /api/scenarios` — Lists saved scenarios from Postgres.
- `POST /api/scenarios` — Saves a new scenario and returns `{ id, shareUrl, result }`.
- `GET /api/scenarios/{id}` — Fetches a single saved scenario by ID.

## 7. Important Links
- **Live Demo:** https://YOUR-APP.vercel.app
- **Health Endpoint:** https://YOUR-APP.vercel.app/health
- **GitHub Repository:** https://github.com/YOUR-USERNAME/YOUR-REPO
- **Demo Video (2–3 min):** https://YOUR-UNLISTED-VIDEO-LINK

## 8. Declaration
This submission is my own individual work completed within the 48-hour hackathon window, and I can explain every file and make a live change during the viva.
**AI tools used:** Declare the AI tools you used here and briefly state what for (e.g., scaffolding Next.js components, drafting formulas, README structure).
