"""
SSE streaming evaluation endpoint.

Calls the RCBAgent, streams reasoning to the client, then saves the
Decision to the DB and updates the User's stats on completion.
"""

import json

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session, joinedload
from sse_starlette.sse import EventSourceResponse

from agent.rcb_agent import RCBAgent
from badges import compute_badges
from database import Decision, Scenario, User, get_db
from routers.deps import get_current_user

router = APIRouter(prefix="/evaluate", tags=["evaluate"])


class EvaluateRequest(BaseModel):
    scenario_id: int
    user_text: str


@router.post("")
async def evaluate(
    body: EvaluateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scenario = db.query(Scenario).filter(Scenario.id == body.scenario_id).first()
    if not scenario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Scenario {body.scenario_id} not found.",
        )
    if not body.user_text or not body.user_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="user_text cannot be empty.",
        )

    scenario_dict = {
        "id": scenario.id,
        "match_phase": scenario.match_phase,
        "over_number": scenario.over_number,
        "wickets": scenario.wickets,
        "run_rate": scenario.run_rate,
        "required_rate": scenario.required_rate,
        "bowler_economy": scenario.bowler_economy,
        "situation_description": scenario.situation_description,
        "captain_decision": scenario.captain_decision,
        "correct_reasoning": scenario.correct_reasoning,
        "decision_type": scenario.decision_type,
    }

    user_id = current_user.id
    scenario_id = scenario.id
    user_text = body.user_text.strip()

    async def event_generator():
        agent = RCBAgent()
        reasoning_chunks = []
        merit_score = 50.0
        captain_decision_text = scenario.captain_decision
        summary_text = ""
        result_saved = False

        try:
            async for chunk in agent.evaluate_stream(scenario_dict, user_text):
                if chunk.startswith("\n__RESULT__\n"):
                    # Parse the final result JSON
                    raw_json = chunk[len("\n__RESULT__\n"):]
                    try:
                        result_data = json.loads(raw_json)
                        merit_score = float(result_data.get("merit_score", 50.0))
                        captain_decision_text = result_data.get(
                            "captain_decision", scenario.captain_decision
                        )
                        summary_text = result_data.get("summary", "")
                    except (json.JSONDecodeError, ValueError):
                        pass

                    # Persist to DB — fresh session to avoid stale state issues
                    new_db = next(get_db())
                    try:
                        full_reasoning = "".join(reasoning_chunks)

                        decision = Decision(
                            user_id=user_id,
                            scenario_id=scenario_id,
                            user_text=user_text,
                            merit_score=merit_score,
                            agent_reasoning=full_reasoning[:4000],
                        )
                        new_db.add(decision)

                        user_record = new_db.query(User).filter(User.id == user_id).first()
                        if user_record:
                            user_record.total_merit_score += merit_score
                            user_record.decisions_count += 1

                        new_db.commit()
                        result_saved = True

                        # ── Streak & badge updates (wrapped so they never break eval) ──
                        try:
                            if user_record:
                                if merit_score >= 70:
                                    user_record.current_streak = (user_record.current_streak or 0) + 1
                                    if user_record.current_streak > (user_record.best_streak or 0):
                                        user_record.best_streak = user_record.current_streak
                                else:
                                    user_record.current_streak = 0

                                all_decisions = (
                                    new_db.query(Decision)
                                    .options(joinedload(Decision.scenario))
                                    .filter(Decision.user_id == user_id)
                                    .all()
                                )
                                new_badges = compute_badges(user_record, all_decisions)
                                user_record.badges = json.dumps(new_badges)
                                new_db.commit()
                        except Exception:
                            try:
                                new_db.rollback()
                            except Exception:
                                pass
                    except Exception:
                        new_db.rollback()
                    finally:
                        new_db.close()

                    # Emit the final result SSE event
                    yield {
                        "data": json.dumps(
                            {
                                "type": "result",
                                "merit_score": merit_score,
                                "captain_decision": captain_decision_text,
                                "reasoning": summary_text or "".join(reasoning_chunks)[-300:],
                            }
                        )
                    }
                else:
                    # Stream reasoning chunk to client
                    reasoning_chunks.append(chunk)
                    yield {
                        "data": json.dumps({"type": "reasoning", "content": chunk})
                    }

        except Exception as exc:
            yield {
                "data": json.dumps(
                    {"type": "error", "content": f"Evaluation failed: {str(exc)}"}
                )
            }

    return EventSourceResponse(event_generator())
