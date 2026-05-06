# RCB Coaching Simulator

An AI-powered IPL cricket coaching simulator where fans make real tactical decisions during match situations, get evaluated by an ML + Agent pipeline, and compete on a global leaderboard.

Built for the **Agentic Premier League** hackathon.

---

## Screenshots

| | |
|---|---|
| ![Login](docs/screenshots/01_login.png) | ![Dashboard](docs/screenshots/02_dashboard.png) |
| *Login* | *Dashboard — KPIs, badges, recent decisions* |
| ![Simulator](docs/screenshots/03_play.png) | ![Tournament](docs/screenshots/04_tournament.png) |
| *Match Simulator — scenario card with pressure meter* | *Weekly Tournament* |
| ![Leaderboard](docs/screenshots/05_leaderboard.png) | ![Profile](docs/screenshots/06_profile.png) |
| *Global Leaderboard* | *Profile — history, badges, level* |

---

## Architecture

```mermaid
graph TB
    subgraph Frontend["Frontend — React 19 + Vite"]
        UI[React Pages]
        UI --> Auth[Auth / Login]
        UI --> Play[Play / Simulator]
        UI --> Result[Result + Agent Reasoning]
        UI --> Tournament[Weekly Tournament]
        UI --> Challenge[Head-to-Head Challenge]
        UI --> Dashboard[Dashboard + Badges]
        UI --> Leaderboard[Global Leaderboard]
        UI --> Profile[Profile + History]
    end

    subgraph Backend["Backend — FastAPI"]
        API[FastAPI App]
        API --> AuthR[/auth — JWT login/register]
        API --> EvalR[/evaluate — SSE stream]
        API --> ScenR[/scenarios — random, replay, historical]
        API --> TournR[/tournament — weekly rounds]
        API --> ChalR[/challenge — P2P links]
        API --> ProfR[/profile — stats, badges, streak]
        API --> LbR[/leaderboard — global rankings]
    end

    subgraph AgentPipeline["Evaluation Pipeline"]
        EvalR --> ML[XGBoost Model\n1,200 training scenarios\nfeatures: phase, RR, wickets, over]
        EvalR --> MCP[MCP Cricket KB\nbowling tactics\nfielding patterns\nhistorical outcomes]
        EvalR --> Gemini[Gemini 2.5 Flash\nAgent reasoning\nSSE streamed to browser]
        ML --> Score[Merit Score 0–100]
        MCP --> Score
        Gemini --> Score
    end

    subgraph DataLayer["Data Layer"]
        DB[(SQLite\nrcb_simulator.db)]
        DB --> Users[users\nstreak · badges · score]
        DB --> Scenarios[scenarios\n50+ IPL situations]
        DB --> Decisions[decisions\nuser_text · merit_score]
        DB --> Challenges[challenges\ntoken · entries]
        DB --> Tournaments[tournaments\nweek · scenario_ids]
    end

    subgraph Features["Key Features"]
        F1[Pressure Meter\nreq_rate vs run_rate + wickets]
        F2[Historical Context\ncaptain decisions split bar]
        F3[Streaks & Badges\n6 achievement types]
        F4[Scenario Replay\n6-ball animated narrative]
        F5[Weekly Tournament\nleaderboard per week]
        F6[Challenge a Friend\nshare link · public scoring]
    end

    Play -->|POST /evaluate| EvalR
    EvalR -->|SSE reasoning stream| Result
    AgentPipeline --> DataLayer
    Frontend -->|Axios + JWT| Backend
    ScenR --> F1
    ScenR --> F2
    ProfR --> F3
    ScenR --> F4
    TournR --> F5
    ChalR --> F6
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router v7 |
| Styling | Pure CSS design system (Barlow Condensed, broadcast aesthetic) |
| Backend | FastAPI, SQLAlchemy, SQLite |
| ML Model | XGBoost regression, trained on 1,200 cricket scenarios |
| AI Agent | Google Gemini 2.5 Flash via `google-genai` |
| Streaming | Server-Sent Events (SSE) for live agent reasoning |
| Auth | JWT (python-jose) + bcrypt |
| Cricket KB | MCP-style knowledge base — bowling, fielding, historical data |

---

## Project Structure

```
├── backend/
│   ├── agent/
│   │   └── rcb_agent.py          # Gemini agent + SSE streaming
│   ├── ml/
│   │   └── model.py              # XGBoost training & inference
│   ├── mcp_server/
│   │   └── cricket_kb.py         # Cricket knowledge base (MCP-style)
│   ├── routers/
│   │   ├── auth.py               # Register / login / JWT
│   │   ├── evaluate.py           # Main evaluation endpoint (SSE)
│   │   ├── scenarios.py          # Random, replay, historical context
│   │   ├── tournament.py         # Weekly tournament logic
│   │   ├── challenge.py          # Head-to-head challenge links
│   │   ├── profile.py            # User stats, badges, streak
│   │   └── leaderboard.py        # Global rankings
│   ├── badges.py                 # Badge computation logic
│   ├── database.py               # SQLAlchemy models
│   ├── scenarios_data.py         # 50+ seeded IPL scenarios
│   └── main.py                   # FastAPI app entry point
│
└── frontend/
    └── src/
        ├── pages/
        │   ├── Play.jsx           # Simulator + decision form
        │   ├── Result.jsx         # Score + agent reasoning + replay
        │   ├── Dashboard.jsx      # Overview + badges + recent
        │   ├── Tournament.jsx     # Weekly tournament
        │   ├── TournamentPlay.jsx # Tournament decision flow
        │   ├── Challenge.jsx      # Public challenge page
        │   ├── Leaderboard.jsx    # Global rankings
        │   └── Profile.jsx        # Full history + badges
        └── components/
            ├── ScenarioCard.jsx   # Pressure meter + historical context
            ├── Navbar.jsx
            ├── MeritBadge.jsx
            └── LoadingSpinner.jsx
```

---

## Evaluation Pipeline

Every decision goes through three layers:

1. **XGBoost ML Model** — scores tactical relevance based on match phase, run rate differential, wickets, and over number. Trained on 1,200 generated scenarios.

2. **MCP Cricket Knowledge Base** — retrieves relevant bowling tactics, fielding patterns, and historical captain decisions for the specific match context.

3. **Gemini 2.5 Flash Agent** — combines the ML score and KB context to reason through the decision and stream a natural language analysis back to the browser in real time via SSE.

Final **Merit Score (0–100)** = weighted combination of all three layers.

---

## Features

- **Live Reasoning Stream** — watch the AI agent think through your decision in real time
- **Pressure Meter** — dynamic index calculated from required rate, run rate, and wickets
- **Historical Context** — captain decision statistics from similar past situations
- **Scenario Replay** — animated ball-by-ball narrative of what happened next
- **Streaks & Badges** — 6 achievement badges (Powerplay Specialist, Death Over Ace, Tactical Genius, Consistent Coach, Century Club, On Fire)
- **Weekly Tournament** — compete on 5 scenarios every week with a separate leaderboard
- **Head-to-Head Challenge** — share a link, make your friend face the same scenario
- **Global Leaderboard** — ranked by total merit score

---

## Running Locally

### Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # add GEMINI_API_KEY and SECRET_KEY
uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev   # runs on http://localhost:5173
```

---

## Environment Variables

```
GEMINI_API_KEY=your_key_here
SECRET_KEY=any_random_secret
DATABASE_URL=sqlite:///./rcb_simulator.db   # optional, defaults to sqlite
```

---

## Deployment Plan

See [Deployment](#deployment) section below.

---

## Deployment

### Option A — Recommended (Free tier)

| Service | What |
|---|---|
| **Railway** | Backend (FastAPI) — auto-deploys from GitHub, persistent disk for SQLite |
| **Vercel** | Frontend (React/Vite) — zero config, instant CDN |

### Option B — Single server

| Service | What |
|---|---|
| **Render** | Both backend + static frontend, free tier available |

### Steps

1. Push to GitHub (public or private)
2. Backend → Railway: connect repo, set root to `backend/`, add env vars
3. Frontend → Vercel: connect repo, set root to `frontend/`, set `VITE_API_URL` to Railway URL
4. Update `frontend/src/api/client.js` base URL to use `import.meta.env.VITE_API_URL`

> For production, swap SQLite → PostgreSQL (Railway provides one free). Schema migration is a single `CREATE TABLE` — SQLAlchemy handles it on startup.
