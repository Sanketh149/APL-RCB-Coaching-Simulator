"""
Head-to-Head Challenge router.

POST /challenge/create          — create a shareable challenge link
GET  /challenge/{token}         — view challenge + entries
POST /challenge/{token}/submit  — submit an answer (ML-only eval)
"""

import secrets
import sys
from pathlib import Path
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import Challenge, ChallengeEntry, Scenario, User, get_db
from routers.deps import get_current_user

router = APIRouter(prefix="/challenge", tags=["challenge"])

# ── ML predict (with fallback if model not loaded) ───────────────────────────
sys.path.insert(0, str(Path(__file__).parent.parent))


def _ml_merit_score(scenario: Scenario, user_text: str) -> float:
    """Run ML-only merit scoring with graceful fallback."""
    try:
        from ml.predict import predict_merit
        pressure_index = min(100.0, max(0.0, (scenario.required_rate - scenario.run_rate) * 10))
        features = {
            "over_number": scenario.over_number,
            "wickets_lost": scenario.wickets,
            "current_run_rate": scenario.run_rate,
            "required_run_rate": scenario.required_rate,
            "bowler_economy": scenario.bowler_economy,
            "bowler_overs_done": 0,
            "match_phase": scenario.match_phase,
            "batting_team_score": 0,
            "target": 0,
            "decision_type": scenario.decision_type,
            "pressure_index": pressure_index,
        }
        return predict_merit(features)
    except Exception:
        # Fallback: simple heuristic — return 55.0
        return 55.0


# ── Schemas ───────────────────────────────────────────────────────────────────

class CreateChallengeRequest(BaseModel):
    scenario_id: int


class SubmitChallengeRequest(BaseModel):
    user_text: str


class ChallengeEntryOut(BaseModel):
    display_name: str
    merit_score: float
    user_text: str


class ChallengeInfoResponse(BaseModel):
    token: str
    scenario_id: int
    match_phase: str
    over_number: int
    situation_description: str
    captain_decision: str
    created_at: datetime
    entries: list[ChallengeEntryOut]


# ── Routes ────────────────────────────────────────────────────────────────────

@router.post("/create")
def create_challenge(
    body: CreateChallengeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scenario = db.query(Scenario).filter(Scenario.id == body.scenario_id).first()
    if not scenario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Scenario {body.scenario_id} not found.",
        )

    token = secrets.token_hex(4)  # 8 hex chars
    challenge = Challenge(
        token=token,
        creator_id=current_user.id,
        scenario_id=body.scenario_id,
    )
    db.add(challenge)
    db.commit()
    db.refresh(challenge)

    return {
        "token": token,
        "share_url": f"/challenge/{token}",
    }


@router.get("/{token}", response_model=ChallengeInfoResponse)
def get_challenge(token: str, db: Session = Depends(get_db)):
    challenge = db.query(Challenge).filter(Challenge.token == token).first()
    if not challenge:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Challenge not found.",
        )

    scenario = challenge.scenario
    entries_out = []
    sorted_entries = sorted(challenge.entries, key=lambda e: e.merit_score, reverse=True)
    for entry in sorted_entries:
        display_name = entry.user.display_name if entry.user else "Unknown"
        entries_out.append(ChallengeEntryOut(
            display_name=display_name,
            merit_score=entry.merit_score,
            user_text=entry.user_text,
        ))

    return ChallengeInfoResponse(
        token=challenge.token,
        scenario_id=scenario.id,
        match_phase=scenario.match_phase,
        over_number=scenario.over_number,
        situation_description=scenario.situation_description,
        captain_decision=scenario.captain_decision,
        created_at=challenge.created_at,
        entries=entries_out,
    )


@router.post("/{token}/submit")
def submit_challenge(
    token: str,
    body: SubmitChallengeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    challenge = db.query(Challenge).filter(Challenge.token == token).first()
    if not challenge:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Challenge not found.",
        )

    if not body.user_text or not body.user_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="user_text cannot be empty.",
        )

    scenario = challenge.scenario
    merit_score = _ml_merit_score(scenario, body.user_text.strip())

    entry = ChallengeEntry(
        challenge_id=challenge.id,
        user_id=current_user.id,
        user_text=body.user_text.strip(),
        merit_score=merit_score,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)

    # Compute rank
    all_scores = sorted(
        [e.merit_score for e in challenge.entries],
        reverse=True,
    )
    rank = all_scores.index(merit_score) + 1

    return {
        "merit_score": round(merit_score, 1),
        "captain_decision": scenario.captain_decision,
        "rank": rank,
    }
