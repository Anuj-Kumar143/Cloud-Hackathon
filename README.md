<<<<<<< HEAD
# CloudWise — Service-Model & Cost Advisor

## 1. Project overview
- **Project name:** CloudWise
- **Name & Roll number:** **Anuj Kumar** (`2500321530035`) — Section `CSE AIML-B`
- **Problem chosen:** Problem 2 — CloudWise (A service-model and cost advisor)
- **Summary:** Cloud advisor recommending IaaS, PaaS, or SaaS with simulated costs and elasticity analysis.

---

## 2. System parameters
All parameters and the complete ABES Cloud rate card are centralized in one config file:
**`backend/src/config/cloudwise.config.js`**

| Parameter | Value |
| :--- | :--- |
| Target utilisation | `70%` (`0.70`) per instance |
| Minimum instances | `1`, at every hour |
| Scale-up delay | `1 hour` (new instance serves traffic only from the next hour) |
| Billing month | `30 days` (`720 hours`) |
| Scaling formula | `instancesNeeded = max(minInstances, ceil(req/s ÷ (capacity × 0.70)))` |

### ABES Cloud rate card (fictional, simulated)
- **IaaS VM Small** (2 vCPU, 4 GB): `₹4/hr`, `100 req/s`
- **IaaS VM Medium** (4 vCPU, 8 GB): `₹8/hr`, `200 req/s`
- **IaaS VM Large** (8 vCPU, 16 GB): `₹16/hr`, `400 req/s`
- **Reserved IaaS**: `40% off`, billed for all `720 hours/month`
- **PaaS app instance**: `₹6/hr`, `150 req/s`, scales one instance at a time
- **SaaS subscription**: `₹150/user/month`, unlimited capacity
- **On-premise server (= VM Large)**: `₹2,40,000` over `36 months` + `₹3,000/month` power/upkeep (`400 req/s`)
- **Storage**: `₹2/GB-month` · **Data transfer out**: `₹5/GB`

---

## 3. Technical architecture
![CloudWise Architecture Diagram](./docs/cloudwise-architecture.png)

| Layer | Platform | Service Model | Why Chosen |
| :--- | :--- | :--- | :--- |
| **Frontend (UI)** | Vercel Hobby (React + Vite + Tailwind + Recharts) | **PaaS / Edge Hosting** | Zero-config Git deployments, global CDN, SPA rewrite support for `/scenario/:id`, and generous free bandwidth. |
| **Backend (API)** | Render Free (Node.js + Express) | **PaaS** | Stateless REST API hosting with automatic `RENDER_GIT_COMMIT` injection for `/health` and zero server OS maintenance. |
| **Database** | MongoDB Atlas M0 Free Cluster | **DBaaS / SaaS** | Managed persistent cloud database so saved scenarios survive backend restarts and redeploys. |
| **PDF Reports** | Client-side (`jsPDF`) | **In-Browser** | Zero backend disk usage, keeping the API completely stateless. |
| **Code & CI/CD** | GitHub (Public Repository) | **SaaS** | Version control, commit history tracking, and automated deploy triggers for Vercel and Render. |

**Stateless design:** Nothing is stored in server RAM or local disk. All saved scenarios live in MongoDB Atlas, and secrets live solely in platform environment variables.

---

## 4. Proof of zero cost
- **Vercel Hobby (Free):** 100 GB bandwidth/month, pauses on limit, never billed.
- **Render Free Web Service:** 750 instance hours/month, sleeps after 15 min idle.
- **MongoDB Atlas M0 (Free Forever):** 512 MB shared cluster, no expiry.
- **GitHub (Free):** Public repository hosting.
- **jsPDF (Open Source):** Runs client-side with zero cloud cost.

**Confirmation:** No credit or debit card was entered on any platform, and no paid or pay-as-you-go plan was started.

---

## 5. Scaling to 800 users
If all 800 students access CloudWise simultaneously:
1. **What stays healthy:** The **Vercel frontend** serves static assets from a global edge CDN with virtually zero strain, and `POST /api/estimate` is a lightweight CPU-bound JSON calculation (~1 ms per request).
2. **What fails first:** The **single Render Free instance** (0.1 vCPU, 512 MB RAM) will queue concurrent requests, experience high latency (especially during a cold start after 15 minutes idle), and potentially trigger out-of-memory or timeout errors. Concurrently, **MongoDB Atlas M0** limits active connections (~500 max connections) and throughput.
3. **How elasticity handles it:**
   - Move the backend API to **autoscaling serverless functions** (e.g., Vercel Functions) or **horizontally scaled stateless containers** (2–5 instances behind a load balancer) using target-utilisation scaling at 70%.
   - Add **MongoDB connection pooling** and a lightweight read cache (e.g., Redis/Upstash free tier or HTTP `Cache-Control` headers) for `GET /api/config` and shared scenario views.
   - Pre-warm or keep minimum 1 active instance during peak evaluation/class windows to avoid 1-minute cold starts and scale-up delay SLA breaches.

---

## 6. Setup and API

### Run locally
```bash
# 1. Start Backend
cd backend
cp .env.example .env   # Fill in ROLL_NO and MONGODB_URI
npm install
npm test               # Runs estimator unit tests
npm start              # Runs on http://localhost:5000

# 2. Start Frontend (in a second terminal)
cd frontend
cp .env.example .env   # Set VITE_API_URL=http://localhost:5000
npm install
npm run dev            # Runs on http://localhost:5173
```

### Environment variables (`.env.example` names only)
- **Backend (`backend/.env.example`):** `PORT`, `NODE_ENV`, `ROLL_NO`, `STUDENT_NAME`, `STUDENT_SECTION`, `PROBLEM_NUMBER`, `COMMIT_SHA`, `MONGODB_URI`, `CORS_ORIGIN`
- **Frontend (`frontend/.env.example`):** `VITE_API_URL`

### REST API endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Returns `{ "roll_no": "...", "problem": 2, "commit": "..." }` |
| `GET` | `/api/config` | Returns system parameters, ABES Cloud rate card, templates, and decision rules |
| `POST` | `/api/estimate` | Accepts workload JSON, returns recommendation, monthly costs, elasticity sim, mixed plan & break-even JSON |
| `GET` | `/api/scenarios` | Lists all saved scenarios from MongoDB Atlas |
| `POST` | `/api/scenarios` | Validates, calculates, saves a scenario, and returns `{ id, sharePath, scenario }` |
| `GET` | `/api/scenarios/:id` | Fetches one saved scenario by shareable `shortId` |
| `DELETE` | `/api/scenarios/:id` | Deletes a saved scenario |
| `GET` | `/api/scenarios/compare?a=<id1>&b=<id2>` | Returns side-by-side comparison and deltas |

#### Sample `POST /api/estimate` request body
```json
{
  "name": "College ERP",
  "users": 120,
  "storageGb": 250,
  "dataOutGb": 180,
  "osControlNeeded": false,
  "dataOnCampus": true,
  "trafficCurve": [12,8,6,5,8,18,45,110,260,390,340,290,210,240,310,280,190,120,75,52,40,28,18,14]
}
```

---

## 7. Important links
- **Live Frontend Demo:** `<PASTE_VERCEL_URL_HERE>`
- **Backend `/health` URL:** `<PASTE_RENDER_URL_HERE>/health`
- **Public GitHub Repository:** https://github.com/abhik0255/cloudwise-hackathon
- **Demo Video (2–3 min):** `<PASTE_UNLISTED_YOUTUBE_OR_DRIVE_URL_HERE>`

---

## 8. Declaration
I declare that this project is my own individual submission built within the 48-hour hackathon window, and I can explain every file and make a live change during the viva.

- **AI tools used:** Gemini (used to help scaffold full-stack React/Express code, design the cost estimation engine, draft the architecture diagram, and review README documentation).
=======
# Cloud-Hackathon
>>>>>>> 1a8ce0236102f288befd88fa6a0d4a97240f16fe
