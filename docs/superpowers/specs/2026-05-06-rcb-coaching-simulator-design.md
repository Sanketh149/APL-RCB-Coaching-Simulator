# RCB Coaching Simulator — Design Spec

## Overview

A cricket coaching simulator where fans make real-time tactical decisions during IPL match situations. Their free-text decisions are evaluated by an ADK Agent that calls an ML model (trained on historical data) and cricket knowledge tools to produce a merit score + streamed reasoning. Fans are ranked globally on a leaderboard.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     FRONTEND (React + Vite)                      │
│  Login → Dashboard → Match Simulator → Result → Leaderboard     │
│                      RCB Theme (Red/Black/Gold)                  │
└───────────────────────────┬─────────────────────────────────────┘
                            │ REST + SSE (streaming)
┌───────────────────────────▼─────────────────────────────────────┐
│                  FastAPI (Thin API Layer)                         │
│  /auth  /scenarios  /evaluate  /leaderboard  /profile            │
└──────────┬──────────────────────────┬───────────────────────────┘
           │                          │
┌──────────▼──────────┐   ┌───────────▼──────────────────────────┐
│   SQLite DB          │   │     ADK Agent (Google Agent Dev Kit)  │
│  users, scores,      │   │                                       │
│  decisions, scenarios│   │  Tool 1: NLP Extractor                │
└─────────────────────┘   │  (free text → structured features)    │
                           │                                       │
                           │  Tool 2: ML Model API                 │
                           │  (features → merit score 0-100)       │
                           │                                       │
                           │  Tool 3: Cricket Knowledge Base (MCP) │
                           │  (historical best practices lookup)   │
                           │                                       │
                           │  Tool 4: Scenario Comparator          │
                           │  (user decision vs captain's actual)  │
                           └───────────────────────────────────────┘
                                         │
                           ┌─────────────▼─────────────┐
                           │   ML Model (sklearn/XGBoost)│
                           │   Trained on 1000+ generated│
                           │   match situations           │
                           └─────────────────────────────┘
```

## Tech Stack

- **Frontend:** React 18 + Vite, TailwindCSS (RCB: red #CC0000, black #1A1A1A, gold #FFD700)
- **Backend:** FastAPI (Python), SQLite (via SQLAlchemy), JWT auth
- **Agent:** Google ADK (Agent Development Kit), Gemini as LLM
- **ML:** XGBoost / RandomForest trained on generated cricket dataset
- **MCP:** Cricket Knowledge Base as MCP server (tools: get_bowling_strategy, get_fielding_placement, get_historical_outcomes)
- **Streaming:** SSE (Server-Sent Events) for agent reasoning output

## Components

### Frontend Screens
1. **Login/Register** — JWT-based, RCB branding
2. **Dashboard** — Fan merit score, rank badge, recent decisions, "Play Now" CTA
3. **Match Simulator** — Scenario card, free-text decision input, submit
4. **Evaluation Result** — Merit score reveal, agent reasoning (streamed), captain's actual decision
5. **Leaderboard** — Global rankings table, filter by scenario type
6. **Profile** — Decision history, accuracy chart

### Backend Services
- `POST /auth/register` + `POST /auth/login` → JWT tokens
- `GET /scenarios/random` → random unplayed scenario for user
- `GET /scenarios/{id}` → scenario detail
- `POST /evaluate` → submit decision, triggers ADK agent, returns SSE stream
- `GET /leaderboard` → ranked users
- `GET /profile/me` → user stats + decision history

### ML Model
- **Dataset:** Generated CSV — 1000 match situations × features
- **Features:** over_number, wickets_lost, current_run_rate, required_run_rate, bowler_economy, bowler_overs_done, match_phase (powerplay/middle/death), batting_team_score, target, decision_type (bowling_change/field_change/batting_strategy)
- **Target:** merit_score (0-100, continuous regression)
- **Model:** XGBoost Regressor (fallback: RandomForest)
- **Accuracy target:** R² > 0.80 on test split

### ADK Agent Tools
1. `extract_decision_features(free_text, scenario)` → structured dict
2. `predict_merit_score(features)` → float (calls ML model endpoint)
3. `lookup_cricket_knowledge(situation_context)` → MCP tool, returns best practices
4. `compare_with_captain(user_decision, captain_decision)` → similarity score

### MCP Server (Cricket Knowledge Base)
- Standalone Python MCP server
- Tools: bowling strategy lookup, fielding placement lookup, historical outcome lookup
- Data source: hardcoded cricket knowledge + generated historical dataset

## Data Model

```
User: id, email, password_hash, display_name, total_merit_score, rank
Scenario: id, match_phase, over_number, wickets, run_rate, required_rate, bowler_economy, situation_description, captain_decision, correct_reasoning
Decision: id, user_id, scenario_id, user_text, merit_score, agent_reasoning, created_at
```

## Scenarios Dataset
- 20+ pre-built scenarios covering:
  - Powerplay (overs 1-6): swing bowling, field restrictions
  - Middle overs (7-15): spin, containment, run rate management  
  - Death overs (16-20): yorkers, bouncers, field placement for boundaries
  - Crisis situations: 3 wickets down in powerplay, last over needing 20+
  - RCB-specific: Kohli batting, Maxwell power hitting, Siraj bowling
