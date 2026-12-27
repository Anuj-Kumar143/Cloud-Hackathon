# CloudWise Submission & Deployment Guide — Abhi Kashyap (2500321530008)

## 1. Exact Git Commands (5 Steady Commits for Full Code/GitHub Marks)
First, create an empty **public** GitHub repo named `cloudwise-hackathon` at https://github.com/new (under `abhik0255`).
Then unzip `cloudwise-hackathon.zip`, open Terminal inside `cloudwise-hackathon`, and run:

```bash
git init
git branch -M main
git remote add origin https://github.com/abhik0255/cloudwise-hackathon.git

# Commit 1: Config & base repo setup
git add .gitignore render.yaml backend/package.json backend/.env.example backend/src/config/cloudwise.config.js
git commit -m "chore: initialize repo and single-file system parameters config"

# Commit 2: Core cost, elasticity, mixed-plan & break-even engine
git add backend/src/services/estimator.service.js backend/tests/estimator.test.js
git commit -m "feat: implement cost estimator, elasticity simulator, and mixed-plan optimizer"

# Commit 3: Express API, MongoDB model & mandatory /health endpoint
git add backend/src/models/Scenario.js backend/src/routes/api.routes.js backend/src/server.js
git commit -m "feat: add Express REST API, MongoDB Atlas schema, and /health endpoint"

# Commit 4: React + Tailwind + Recharts frontend & PDF export
git add frontend/
git commit -m "feat: build React advisor dashboard, charts, comparison, and PDF export"

# Commit 5: README, architecture diagram & checklist
git add README.md docs/cloudwise-architecture.png SUBMISSION_CHECKLIST.md
git commit -m "docs: add architecture diagram and 8-section hackathon README"

git push -u origin main
```

---

## 2. Zero-Cost Cloud Deployment (No Card Required)

### A. MongoDB Atlas M0 (Database)
1. Go to https://cloud.mongodb.com → sign up with your college email.
2. Create an **M0 Free** cluster (e.g., AWS Mumbai `ap-south-1`).
3. Create a DB user + password.
4. Under **Network Access** → add IP `0.0.0.0/0`.
5. Copy the connection string (`mongodb+srv://...`), replace `<password>`, and save it for Render.

### B. Render Free (Backend API)
1. Go to https://render.com → sign in with GitHub (`abhik0255`).
2. **New + → Web Service** → select `abhik0255/cloudwise-hackathon`.
3. Settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** `Free`
   - **Health Check Path:** `/health`
4. Environment Variables:
   - `ROLL_NO` = `2500321530008`
   - `PROBLEM_NUMBER` = `2`
   - `MONGODB_URI` = your Atlas M0 URI
   - `CORS_ORIGIN` = your Vercel URL (update right after Step C)
5. Deploy and verify `https://<your-render-url>/health` returns:
   `{ "roll_no": "2500321530008", "problem": 2, "commit": "<7-char-sha>" }`

### C. Vercel Hobby (Frontend UI)
1. Go to https://vercel.com → sign in with GitHub (`abhik0255`).
2. **Add New → Project** → import `abhik0255/cloudwise-hackathon`.
3. Settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
4. Environment Variable:
   - `VITE_API_URL` = `https://<your-render-url>` (no trailing slash)
5. Deploy! Then copy your Vercel URL into Render's `CORS_ORIGIN` and save.

---

## 3. Ready-to-Paste Google Form Values
- **University roll number:** `2500321530008`
- **Full name:** `Abhi Kashyap`
- **Section:** `CSE AIML`
- **Problem chosen:** `2 CloudWise`
- **Deployed frontend URL:** `<your Vercel URL>`
- **Backend `/health` URL:** `<your Render URL>/health`
- **Public GitHub repository URL:** `https://github.com/abhik0255/cloudwise-hackathon`
- **Demo video link (2 to 3 min):** `<unlisted YouTube or Drive view link>`
- **Architecture diagram:** Upload `cloudwise-architecture.png`
- **Cloud services used for each layer:** `Frontend: Vercel Hobby (React + Vite static SPA, PaaS/Edge). Backend: Render Free Web Service (Node.js/Express REST API, PaaS). Database: MongoDB Atlas M0 Free Cluster (DBaaS). Code & CI/CD: GitHub Public Repository (SaaS). PDF export: Client-side jsPDF (no server storage).`
- **Test login for evaluators:** `No login required — public advisor with shareable /scenario/{id} URLs.`
- **AI tools used and what for:** `Gemini — scaffolding the React/Express codebase, implementing the deterministic cost & elasticity engine, generating the architecture diagram, and structuring the README documentation.`
- **Declaration checkbox:** Tick ✅

---

## 4. 2.5-Minute Demo Video Script
- **0:00–0:20:** Introduce yourself (`Abhi Kashyap, 2500321530008, CSE AIML`), show the live Vercel URL and the Render `/health` JSON matching your latest GitHub commit.
- **0:20–0:55:** On **Advisor**, click *Food Delivery Startup* → **Analyze Workload**. Show the Recommendation (`PaaS / Public Cloud`) and Monthly Cost Comparison table (compute, storage, transfer separate).
- **0:55–1:30:** Scroll to **24-Hour Elasticity Simulator** (explain over-provisioning waste %, savings, and SLA breach hours from 1h delay). Show the **Bonus Mixed Plan Optimizer** and **Break-Even Chart**.
- **1:30–2:00:** Click **Export PDF** (show downloaded PDF). Click **Save & Get Share Link** and open `/scenario/{id}` in a new tab to prove MongoDB persistence.
- **2:00–2:30:** Show **Compare** (two saved scenarios side by side) and **How we decide** (transparent rules + ABES Cloud rate card). Wrap up!
