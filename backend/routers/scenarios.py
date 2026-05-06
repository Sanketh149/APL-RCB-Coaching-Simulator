import random
import sys
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Any

from database import Decision, Scenario, User, get_db
from routers.deps import get_current_user

# Make sure mcp_server is importable
sys.path.insert(0, str(Path(__file__).parent.parent))
from mcp_server.cricket_kb import get_bowling_strategy, get_fielding_placement, get_historical_outcomes

router = APIRouter(prefix="/scenarios", tags=["scenarios"])


# ── Response schema ───────────────────────────────────────────────────────────

class ScenarioOut(BaseModel):
    id: int
    match_phase: str
    over_number: int
    wickets: int
    run_rate: float
    required_rate: float
    bowler_economy: float
    situation_description: str
    captain_decision: str
    correct_reasoning: str
    decision_type: str

    class Config:
        from_attributes = True


# ── Routes ────────────────────────────────────────────────────────────────────

@router.get("/", response_model=list[ScenarioOut])
def list_scenarios(db: Session = Depends(get_db)):
    return db.query(Scenario).all()


@router.get("/random", response_model=ScenarioOut)
def random_scenario(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    played_ids = (
        db.query(Decision.scenario_id)
        .filter(Decision.user_id == current_user.id)
        .subquery()
    )
    unplayed = (
        db.query(Scenario).filter(Scenario.id.notin_(played_ids)).all()
    )

    if not unplayed:
        # All scenarios played — reset and return any random scenario
        all_scenarios = db.query(Scenario).all()
        if not all_scenarios:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No scenarios found. Please seed the database.",
            )
        return random.choice(all_scenarios)

    return random.choice(unplayed)


@router.get("/{scenario_id}", response_model=ScenarioOut)
def get_scenario(scenario_id: int, db: Session = Depends(get_db)):
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Scenario {scenario_id} not found.",
        )
    return scenario


# ── Feature 1: Scenario Replay Mode ──────────────────────────────────────────

_BALL_EVENTS = ["dot", "single", "double", "boundary", "six", "wicket"]

_EVENT_RUNS = {
    "dot": 0,
    "single": 1,
    "double": 2,
    "boundary": 4,
    "six": 6,
    "wicket": 0,
}

_EVENT_WEIGHTS_GOOD = [15, 25, 15, 25, 10, 10]   # good decision: more boundaries
_EVENT_WEIGHTS_NORMAL = [20, 30, 15, 15, 5, 15]   # normal: more dot/wickets


def _generate_replay(scenario: Scenario) -> dict:
    """Generate deterministic ball-by-ball replay seeded by scenario.id."""
    rng = random.Random(scenario.id)

    # Decide weighting based on captain_decision quality (use correct_reasoning length as proxy)
    # More importantly, use the phase to calibrate
    phase = scenario.match_phase.lower()
    is_death = phase == "death"
    is_powerplay = phase == "powerplay"

    weights = _EVENT_WEIGHTS_GOOD if is_death else _EVENT_WEIGHTS_NORMAL

    over_base = scenario.over_number
    balls = []
    total_runs = 0

    for ball_num in range(6):
        over_str = f"{over_base}.{ball_num + 1}"
        event = rng.choices(_BALL_EVENTS, weights=weights, k=1)[0]
        runs = _EVENT_RUNS[event]

        # Build a narrative description
        if event == "dot":
            descriptions = [
                f"Tight delivery on off stump — defended back to the bowler. Dot ball.",
                f"Full-length delivery, pushed to mid-off. No run.",
                f"Back of a length, played into the covers. Captain's field holds.",
            ]
        elif event == "single":
            descriptions = [
                f"Clipped off the pads, squeezed through for a single.",
                f"Nudged into the leg side — quick single taken.",
                f"Driven towards mid-on, batters scamper through for one.",
            ]
        elif event == "double":
            descriptions = [
                f"Lofted over mid-on, well-placed — two runs.",
                f"Driven through the covers, deep fielder cuts it off — two.",
                f"Played fine down the leg side, two taken comfortably.",
            ]
        elif event == "boundary":
            descriptions = [
                f"Full toss smashed through the covers — FOUR! Great connection.",
                f"Driven on the up, splits the gap at extra cover — FOUR!",
                f"Flicked off the pads, races to the fine leg boundary — FOUR!",
            ]
        elif event == "six":
            descriptions = [
                f"Slog sweep dispatched over deep mid-wicket — SIX! What a blow!",
                f"Launched over long-on into the crowd — SIX! Pure timing.",
                f"Pulled ferociously over square leg — SIX! That's out of here!",
            ]
        else:  # wicket
            descriptions = [
                f"Caught at deep mid-wicket! Went for the big one and found the fielder. WICKET!",
                f"Bowled through the gate! Tried to go over the top, beaten for pace. WICKET!",
                f"Stumped! Came down the pitch, missed the slog — keeper does the rest. WICKET!",
            ]

        desc = rng.choice(descriptions)
        balls.append({
            "ball": over_str,
            "description": desc,
            "runs": runs,
            "event": event,
        })
        total_runs += runs

    # Build outcome string
    wickets_in_replay = sum(1 for b in balls if b["event"] == "wicket")
    if scenario.match_phase.lower() == "death":
        if total_runs >= 15:
            outcome = f"RCB scored {total_runs} runs in the over — outstanding death batting!"
        elif total_runs >= 10:
            outcome = f"RCB scored {total_runs} runs in the over — solid death execution."
        else:
            outcome = f"RCB restricted to {total_runs} runs in the over — disciplined bowling."
    else:
        if wickets_in_replay >= 2:
            outcome = f"RCB took {wickets_in_replay} wickets while conceding {total_runs} runs — excellent pressure bowling!"
        elif total_runs <= 6:
            outcome = f"RCB defended successfully — only {total_runs} runs conceded in the over."
        else:
            outcome = f"Opposition scored {total_runs} runs in the over — RCB needed tighter lines."

    return {"balls": balls, "outcome": outcome}


@router.get("/{scenario_id}/replay")
def scenario_replay(scenario_id: int, db: Session = Depends(get_db)):
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Scenario {scenario_id} not found.",
        )
    return _generate_replay(scenario)


# ── Feature 6: Historical Comparison ─────────────────────────────────────────

@router.get("/{scenario_id}/historical")
def scenario_historical(scenario_id: int, db: Session = Depends(get_db)):
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Scenario {scenario_id} not found.",
        )

    bowling_insight = get_bowling_strategy(
        phase=scenario.match_phase,
        wickets=scenario.wickets,
        economy=scenario.bowler_economy,
    )
    fielding_insight = get_fielding_placement(
        phase=scenario.match_phase,
        required_rate=scenario.required_rate,
        wickets=scenario.wickets,
    )
    # Compute pressure index (0-100) from required vs run rate
    pressure_index = min(
        100.0,
        max(0.0, (scenario.required_rate - scenario.run_rate) * 10),
    )
    historical_outcome = get_historical_outcomes(
        decision_type=scenario.decision_type,
        match_phase=scenario.match_phase,
        pressure_index=pressure_index,
    )

    # Deterministic stats seeded by scenario.id
    rng = random.Random(scenario.id)
    total_matches = rng.randint(600, 1100)
    pct_change = rng.randint(60, 80)
    pct_hold = 100 - pct_change
    success_change = rng.randint(65, 82)
    success_hold = rng.randint(30, 50)

    return {
        "bowling_insight": bowling_insight,
        "fielding_insight": fielding_insight,
        "historical_outcome": historical_outcome,
        "similar_situations": {
            "total_matches": total_matches,
            "captain_changed_bowling": f"{pct_change}%",
            "captain_held_back": f"{pct_hold}%",
            "success_rate_change": f"{success_change}%",
            "success_rate_hold": f"{success_hold}%",
        },
    }
