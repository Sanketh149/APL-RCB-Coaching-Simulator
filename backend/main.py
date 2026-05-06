"""
RCB Coaching Simulator — FastAPI backend entry point.
"""

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import create_tables
from routers.auth import router as auth_router
from routers.challenge import router as challenge_router
from routers.evaluate import router as evaluate_router
from routers.leaderboard import router as leaderboard_router
from routers.profile import router as profile_router
from routers.scenarios import router as scenarios_router
from routers.tournament import router as tournament_router

app = FastAPI(
    title="RCB Coaching Simulator API",
    description="IPL cricket coaching simulator — evaluate your captaincy decisions like a pro.",
    version="1.0.0",
)

# ── CORS (allow all origins for dev/demo) ─────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Startup ───────────────────────────────────────────────────────────────────

@app.on_event("startup")
def on_startup():
    create_tables()


# ── Routers ───────────────────────────────────────────────────────────────────

app.include_router(auth_router)
app.include_router(scenarios_router)
app.include_router(evaluate_router)
app.include_router(leaderboard_router)
app.include_router(profile_router)
app.include_router(challenge_router)
app.include_router(tournament_router)


# ── Health check ──────────────────────────────────────────────────────────────

@app.get("/health", tags=["health"])
def health():
    return {"status": "ok", "app": "RCB Coaching Simulator"}


# ── Dev runner ────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
