import json
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session, joinedload

from database import Decision, User, get_db
from routers.deps import get_current_user

router = APIRouter(prefix="/profile", tags=["profile"])


# ── Schemas ───────────────────────────────────────────────────────────────────

class ScenarioSummary(BaseModel):
    id: int
    match_phase: str
    over_number: int
    situation_description: str
    decision_type: str

    class Config:
        from_attributes = True


class DecisionHistory(BaseModel):
    id: int
    scenario: ScenarioSummary
    user_text: str
    merit_score: float
    agent_reasoning: str
    created_at: datetime

    class Config:
        from_attributes = True


class ProfileResponse(BaseModel):
    id: int
    email: str
    display_name: str
    total_merit_score: float
    decisions_count: int
    average_merit_score: float
    created_at: datetime
    recent_decisions: list[DecisionHistory]
    current_streak: int
    best_streak: int
    badges: list[str]

    class Config:
        from_attributes = True


class BadgesResponse(BaseModel):
    badges: list[str]
    current_streak: int
    best_streak: int


# ── Routes ────────────────────────────────────────────────────────────────────

@router.get("/me", response_model=ProfileResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    recent_decisions = (
        db.query(Decision)
        .options(joinedload(Decision.scenario))
        .filter(Decision.user_id == current_user.id)
        .order_by(Decision.created_at.desc())
        .limit(10)
        .all()
    )

    avg = (
        current_user.total_merit_score / current_user.decisions_count
        if current_user.decisions_count > 0
        else 0.0
    )

    try:
        badges_list = json.loads(current_user.badges or "[]")
    except (json.JSONDecodeError, TypeError):
        badges_list = []

    return ProfileResponse(
        id=current_user.id,
        email=current_user.email,
        display_name=current_user.display_name,
        total_merit_score=round(current_user.total_merit_score, 1),
        decisions_count=current_user.decisions_count,
        average_merit_score=round(avg, 1),
        created_at=current_user.created_at,
        current_streak=current_user.current_streak or 0,
        best_streak=current_user.best_streak or 0,
        badges=badges_list,
        recent_decisions=[
            DecisionHistory(
                id=d.id,
                scenario=ScenarioSummary(
                    id=d.scenario.id,
                    match_phase=d.scenario.match_phase,
                    over_number=d.scenario.over_number,
                    situation_description=d.scenario.situation_description,
                    decision_type=d.scenario.decision_type,
                ),
                user_text=d.user_text,
                merit_score=d.merit_score,
                agent_reasoning=d.agent_reasoning,
                created_at=d.created_at,
            )
            for d in recent_decisions
        ],
    )


@router.get("/badges", response_model=BadgesResponse)
def get_badges(
    current_user: User = Depends(get_current_user),
):
    try:
        badges_list = json.loads(current_user.badges or "[]")
    except (json.JSONDecodeError, TypeError):
        badges_list = []

    return BadgesResponse(
        badges=badges_list,
        current_streak=current_user.current_streak or 0,
        best_streak=current_user.best_streak or 0,
    )
