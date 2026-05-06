"""
Weekly Tournament router.

GET  /tournament/current               — current week's tournament (auth optional)
GET  /tournament/{week}/leaderboard    — top 20 for a given week
POST /tournament/submit                — submit a scenario answer (ML-only)
"""

import json
import sys
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import Scenario, Tournament, TournamentEntry, User, get_db

router = APIRouter(prefix="/tournament", tags=["tournament"])

# ── Optional auth ─────────────────────────────────────────────────────────────
import os
SECRET_KEY = os.environ.get("SECRET_KEY", "rcb-secret-key-2024")
ALGORITHM = "HS256"

_optional_oauth2 = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=False)


def get_optional_user(
    token: Optional[str] = Depends(_optional_oauth2),
    db: Session = Depends(get_db),
) -> Optional[User]:
    if not token:
        return None
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            return None
        return db.query(User).filter(User.id == int(user_id)).first()
    except (JWTError, Exception):
        return None


def get_required_user(
    token: Optional[str] = Depends(_optional_oauth2),
    db: Session = Depends(get_db),
) -> User:
    user = get_optional_user(token, db)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


# ── ML predict (with fallback) ────────────────────────────────────────────────
sys.path.insert(0, str(Path(__file__).parent.parent))


def _ml_merit_score(scenario: Scenario, user_text: str) -> float:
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
        return 55.0


# ── Week helpers ──────────────────────────────────────────────────────────────

def _current_iso_week() -> int:
    return datetime.utcnow().isocalendar()[1]


def _week_start_end(week_number: int, year: int = None):
    if year is None:
        year = datetime.utcnow().year
    # ISO week — Monday of the week
    jan4 = datetime(year, 1, 4)
    start = jan4 + timedelta(weeks=week_number - jan4.isocalendar()[1], days=-jan4.weekday())
    end = start + timedelta(days=7)
    return start, end


def _get_or_create_tournament(db: Session) -> Tournament:
    week = _current_iso_week()
    tournament = db.query(Tournament).filter(Tournament.week_number == week).first()
    if tournament:
        return tournament

    # Auto-create by picking 5 random scenario IDs
    all_ids = [row[0] for row in db.query(Scenario.id).all()]
    if len(all_ids) < 5:
        selected = all_ids
    else:
        import random
        selected = random.sample(all_ids, 5)

    starts_at, ends_at = _week_start_end(week)
    tournament = Tournament(
        week_number=week,
        title=f"RCB Weekly Tournament — Week {week}",
        scenario_ids=json.dumps(selected),
        starts_at=starts_at,
        ends_at=ends_at,
    )
    db.add(tournament)
    db.commit()
    db.refresh(tournament)
    return tournament


# ── Schemas ───────────────────────────────────────────────────────────────────

class TournamentScenarioOut(BaseModel):
    id: int
    match_phase: str
    over_number: int
    situation_description: str
    decision_type: str


class TournamentCurrentResponse(BaseModel):
    id: int
    week_number: int
    title: str
    scenarios: list[TournamentScenarioOut]
    entry_count: int
    starts_at: datetime
    ends_at: datetime
    user_completed: Optional[bool] = None
    user_decisions_completed: Optional[int] = None


class TournamentLeaderboardEntry(BaseModel):
    rank: int
    display_name: str
    total_score: float
    decisions_completed: int


class TournamentSubmitRequest(BaseModel):
    scenario_id: int
    user_text: str
    tournament_id: int


# ── Routes ────────────────────────────────────────────────────────────────────

@router.get("/current", response_model=TournamentCurrentResponse)
def get_current_tournament(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    tournament = _get_or_create_tournament(db)
    scenario_ids = json.loads(tournament.scenario_ids)

    scenarios = (
        db.query(Scenario)
        .filter(Scenario.id.in_(scenario_ids))
        .all()
    )

    entry_count = len(tournament.entries)

    user_completed = None
    user_decisions_completed = None
    if current_user:
        user_entry = next(
            (e for e in tournament.entries if e.user_id == current_user.id),
            None,
        )
        if user_entry:
            submitted = json.loads(user_entry.submitted_scenario_ids or "[]")
            user_decisions_completed = len(submitted)
            user_completed = user_decisions_completed >= len(scenario_ids)
        else:
            user_decisions_completed = 0
            user_completed = False

    return TournamentCurrentResponse(
        id=tournament.id,
        week_number=tournament.week_number,
        title=tournament.title,
        scenarios=[
            TournamentScenarioOut(
                id=s.id,
                match_phase=s.match_phase,
                over_number=s.over_number,
                situation_description=s.situation_description,
                decision_type=s.decision_type,
            )
            for s in scenarios
        ],
        entry_count=entry_count,
        starts_at=tournament.starts_at,
        ends_at=tournament.ends_at,
        user_completed=user_completed,
        user_decisions_completed=user_decisions_completed,
    )


@router.get("/{week}/leaderboard", response_model=list[TournamentLeaderboardEntry])
def tournament_leaderboard(week: int, db: Session = Depends(get_db)):
    tournament = db.query(Tournament).filter(Tournament.week_number == week).first()
    if not tournament:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No tournament found for week {week}.",
        )

    entries = (
        db.query(TournamentEntry)
        .filter(TournamentEntry.tournament_id == tournament.id)
        .order_by(TournamentEntry.total_score.desc())
        .limit(20)
        .all()
    )

    result = []
    for rank, entry in enumerate(entries, start=1):
        display_name = entry.user.display_name if entry.user else "Unknown"
        result.append(
            TournamentLeaderboardEntry(
                rank=rank,
                display_name=display_name,
                total_score=round(entry.total_score, 1),
                decisions_completed=entry.decisions_completed,
            )
        )
    return result


@router.post("/submit")
def submit_tournament(
    body: TournamentSubmitRequest,
    current_user: User = Depends(get_required_user),
    db: Session = Depends(get_db),
):
    tournament = db.query(Tournament).filter(Tournament.id == body.tournament_id).first()
    if not tournament:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tournament not found.",
        )

    scenario_ids = json.loads(tournament.scenario_ids)
    if body.scenario_id not in scenario_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This scenario is not part of the tournament.",
        )

    scenario = db.query(Scenario).filter(Scenario.id == body.scenario_id).first()
    if not scenario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scenario not found.",
        )

    if not body.user_text or not body.user_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="user_text cannot be empty.",
        )

    # Find or create TournamentEntry for this user
    user_entry = (
        db.query(TournamentEntry)
        .filter(
            TournamentEntry.tournament_id == tournament.id,
            TournamentEntry.user_id == current_user.id,
        )
        .first()
    )

    if user_entry:
        submitted = json.loads(user_entry.submitted_scenario_ids or "[]")
        if body.scenario_id in submitted:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You have already submitted this scenario in this tournament.",
            )
    else:
        user_entry = TournamentEntry(
            tournament_id=tournament.id,
            user_id=current_user.id,
            total_score=0.0,
            decisions_completed=0,
            submitted_scenario_ids="[]",
        )
        db.add(user_entry)
        db.flush()
        submitted = []

    merit_score = _ml_merit_score(scenario, body.user_text.strip())

    user_entry.total_score += merit_score
    user_entry.decisions_completed += 1
    submitted.append(body.scenario_id)
    user_entry.submitted_scenario_ids = json.dumps(submitted)
    db.commit()

    return {
        "merit_score": round(merit_score, 1),
        "total_score": round(user_entry.total_score, 1),
        "decisions_completed": user_entry.decisions_completed,
    }
