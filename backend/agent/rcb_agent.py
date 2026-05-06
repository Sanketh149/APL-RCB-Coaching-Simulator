"""
RCB Coaching Simulator — ADK-style evaluation agent.

Uses Google Gemini to reason about a captain's decision, cross-references
the cricket knowledge base, and optionally calls the ML model for a
data-driven merit score component.
"""

import json
import os
import random
import re
import sys
from pathlib import Path
from typing import AsyncGenerator

# Allow importing from project root
sys.path.insert(0, str(Path(__file__).parent.parent))

from mcp_server.cricket_kb import (
    get_bowling_strategy,
    get_fielding_placement,
    get_historical_outcomes,
)


# ── ML helper ────────────────────────────────────────────────────────────────

def _ml_merit_score(scenario: dict, decision_type_num: int) -> float:
    """
    Tries to get an ML-based merit score. Falls back gracefully if model not found.
    """
    try:
        from ml.predict import predict_merit

        phase_map = {"powerplay": 0, "middle": 1, "death": 2}
        features = {
            "over_number": scenario.get("over_number", 10),
            "wickets_lost": scenario.get("wickets", 0),
            "current_run_rate": scenario.get("run_rate", 8.0),
            "required_run_rate": scenario.get("required_rate", 9.0),
            "bowler_economy": scenario.get("bowler_economy", 8.0),
            "bowler_overs_done": 2,
            "match_phase": phase_map.get(scenario.get("match_phase", "middle"), 1),
            "batting_team_score": int(scenario.get("run_rate", 8.0) * scenario.get("over_number", 10)),
            "target": 175,
            "decision_type": decision_type_num,
            "pressure_index": _calc_pressure(scenario),
        }
        return predict_merit(features)
    except Exception:
        # ML model not yet trained — use a fallback heuristic score
        return round(50.0 + random.uniform(-10, 20), 1)


def _calc_pressure(scenario: dict) -> float:
    """Compute a 0-100 pressure index from scenario fields."""
    wickets = scenario.get("wickets", 0)
    rr = scenario.get("run_rate", 8.0)
    req = scenario.get("required_rate", 9.0)

    rate_diff = max(0, req - rr)
    wicket_factor = wickets * 8
    pressure = min(100, rate_diff * 12 + wicket_factor)
    return round(pressure, 1)


# ── Gemini client ─────────────────────────────────────────────────────────────

def _build_gemini_client():
    """Returns a configured Gemini GenerativeModel or None if key not set."""
    api_key = os.getenv("GEMINI_API_KEY", "")
    if not api_key:
        return None
    try:
        import google.generativeai as genai  # type: ignore
        genai.configure(api_key=api_key)
        return genai.GenerativeModel("gemini-2.5-flash")
    except Exception:
        try:
            import google.generativeai as genai  # type: ignore
            genai.configure(api_key=api_key)
            return genai.GenerativeModel("gemini-1.5-flash")
        except Exception:
            return None


def _build_genai_client():
    """Returns a google.genai.Client or None."""
    api_key = os.getenv("GEMINI_API_KEY", "")
    if not api_key:
        return None
    try:
        from google import genai  # type: ignore
        client = genai.Client(api_key=api_key)
        return client
    except Exception:
        return None


_RESULT_SENTINEL = "\n__RESULT__\n"


# ── Mock fallback ─────────────────────────────────────────────────────────────

async def _mock_stream(scenario: dict, user_text: str, merit_score: float) -> AsyncGenerator[str, None]:
    """Yields a structured mock evaluation when Gemini is unavailable."""
    phase = scenario.get("match_phase", "unknown")
    over = scenario.get("over_number", 0)
    captain = scenario.get("captain_decision", "N/A")

    chunks = [
        f"Analyzing the {phase} scenario at over {over}...\n\n",
        f"Your decision: \"{user_text}\"\n\n",
        "Let me evaluate this against the optimal captain's decision...\n\n",
        f"The correct tactical approach here is: {captain}\n\n",
        f"Reasoning: {scenario.get('correct_reasoning', '')}\n\n",
        "Based on this analysis, here is the cricket knowledge context:\n",
    ]

    # Add KB context
    kb_advice = get_bowling_strategy(
        phase, scenario.get("wickets", 0), scenario.get("bowler_economy", 8.0)
    )
    chunks.append(f"{kb_advice}\n\n")

    historical = get_historical_outcomes(
        scenario.get("decision_type", "batting_strategy"),
        phase,
        _calc_pressure(scenario),
    )
    chunks.append(f"Historical context: {historical}\n\n")

    for chunk in chunks:
        yield chunk

    # Final JSON result
    result = {
        "merit_score": merit_score,
        "captain_decision": captain,
        "summary": (
            f"Your decision scored {merit_score:.1f}/100. "
            f"The optimal approach was: {captain[:80]}..."
            if len(captain) > 80
            else f"Your decision scored {merit_score:.1f}/100. The optimal approach: {captain}"
        ),
    }
    yield _RESULT_SENTINEL + json.dumps(result)


# ── Agent class ───────────────────────────────────────────────────────────────

class RCBAgent:
    """
    ADK-style agent for evaluating cricket captain decisions.

    Usage:
        agent = RCBAgent()
        async for chunk in agent.evaluate_stream(scenario_dict, user_text):
            print(chunk)
    """

    DECISION_TYPE_MAP = {"bowling_change": 0, "field_change": 1, "batting_strategy": 2}

    def __init__(self):
        self._genai_client = _build_genai_client()
        self._gemini_model = _build_gemini_client() if not self._genai_client else None

    def _build_prompt(
        self,
        scenario: dict,
        user_text: str,
        kb_bowling: str,
        kb_fielding: str,
        kb_historical: str,
        ml_score: float,
    ) -> str:
        return f"""You are an expert IPL cricket coaching analyst for Royal Challengers Bengaluru (RCB).
Evaluate the captain's decision below with deep cricket expertise.

## MATCH SITUATION
- Phase: {scenario.get('match_phase', 'unknown')} overs
- Over: {scenario.get('over_number', 0)}
- Wickets fallen: {scenario.get('wickets', 0)}
- Current run rate: {scenario.get('run_rate', 0):.1f}
- Required run rate: {scenario.get('required_rate', 0):.1f}
- Bowler economy: {scenario.get('bowler_economy', 0):.1f}
- Pressure Index: {_calc_pressure(scenario):.0f}/100

## SITUATION DESCRIPTION
{scenario.get('situation_description', '')}

## CAPTAIN'S DECISION TYPE
{scenario.get('decision_type', '').replace('_', ' ').title()}

## USER'S DECISION
"{user_text}"

## OPTIMAL CAPTAIN'S DECISION (reference)
{scenario.get('captain_decision', '')}

## CORRECT REASONING (reference)
{scenario.get('correct_reasoning', '')}

## CRICKET KNOWLEDGE BASE CONTEXT
Bowling Strategy: {kb_bowling}

Fielding Placement: {kb_fielding}

Historical Outcomes: {kb_historical}

## YOUR TASK
1. Analyse the user's decision against the optimal decision
2. Provide detailed reasoning (3-5 sentences) covering:
   - What the user got right
   - What they missed or could improve
   - How the decision relates to RCB's specific strengths/players
3. Score the final merit (0-100) based ONLY on these criteria — ignore any ML hints:
   - Alignment with optimal decision (40%): if the user said essentially the same thing, score 35-40 on this component
   - Tactical reasoning quality (30%): how specific and well-reasoned is the decision
   - Understanding of match pressure (20%): does the decision reflect the pressure index
   - RCB player awareness (10%): are specific players or matchups mentioned

   A decision that matches the optimal call should score 70-90. Only score below 40 if the decision is completely wrong or contradicts the optimal approach.

Think step-by-step through the reasoning first, then conclude with the final score.
IMPORTANT: The very last line of your response must be ONLY this JSON — no markdown, no backticks, no code fences, no extra text after it:
{{"merit_score": <number 0-100>, "captain_decision": "<optimal decision one sentence>", "summary": "<your 1-sentence verdict>"}}"""

    async def evaluate_stream(
        self, scenario: dict, user_text: str
    ) -> AsyncGenerator[str, None]:
        """
        Async generator that streams evaluation chunks.
        Each chunk is a string.
        The final chunk contains a JSON object prefixed with '__RESULT__\\n'.
        """
        dt_num = self.DECISION_TYPE_MAP.get(
            scenario.get("decision_type", "batting_strategy"), 2
        )
        ml_score = _ml_merit_score(scenario, dt_num)

        # Gather KB context
        phase = scenario.get("match_phase", "middle")
        kb_bowling = get_bowling_strategy(
            phase,
            scenario.get("wickets", 0),
            scenario.get("bowler_economy", 8.0),
        )
        kb_fielding = get_fielding_placement(
            phase,
            scenario.get("required_rate", 9.0),
            scenario.get("wickets", 0),
        )
        kb_historical = get_historical_outcomes(
            scenario.get("decision_type", "batting_strategy"),
            phase,
            _calc_pressure(scenario),
        )

        # Try google.genai (newer SDK) streaming
        if self._genai_client is not None:
            async for chunk in self._stream_with_genai(
                scenario, user_text, kb_bowling, kb_fielding, kb_historical, ml_score
            ):
                yield chunk
            return

        # Try google.generativeai (classic SDK) streaming
        if self._gemini_model is not None:
            async for chunk in self._stream_with_generativeai(
                scenario, user_text, kb_bowling, kb_fielding, kb_historical, ml_score
            ):
                yield chunk
            return

        # Fallback mock
        async for chunk in _mock_stream(scenario, user_text, ml_score):
            yield chunk

    async def _stream_with_genai(
        self, scenario, user_text, kb_bowling, kb_fielding, kb_historical, ml_score
    ) -> AsyncGenerator[str, None]:
        """Stream using the google.genai client."""
        try:
            prompt = self._build_prompt(
                scenario, user_text, kb_bowling, kb_fielding, kb_historical, ml_score
            )
            full_text = ""
            response = self._genai_client.models.generate_content_stream(
                model="gemini-2.5-flash",
                contents=prompt,
            )
            for chunk in response:
                text = chunk.text if hasattr(chunk, "text") else str(chunk)
                full_text += text
                yield text

            # Parse and emit structured result
            result = _extract_result_json(full_text, ml_score, scenario)
            yield _RESULT_SENTINEL + json.dumps(result)

        except Exception as e:
            print(f"[RCBAgent] Gemini error: {e}")
            async for chunk in _mock_stream(scenario, user_text, ml_score):
                yield chunk

    async def _stream_with_generativeai(
        self, scenario, user_text, kb_bowling, kb_fielding, kb_historical, ml_score
    ) -> AsyncGenerator[str, None]:
        """Stream using the legacy google.generativeai client."""
        try:
            prompt = self._build_prompt(
                scenario, user_text, kb_bowling, kb_fielding, kb_historical, ml_score
            )
            full_text = ""
            response = self._gemini_model.generate_content(
                prompt, stream=True
            )
            for chunk in response:
                text = chunk.text if hasattr(chunk, "text") else ""
                if text:
                    full_text += text
                    yield text

            result = _extract_result_json(full_text, ml_score, scenario)
            yield _RESULT_SENTINEL + json.dumps(result)

        except Exception:
            async for chunk in _mock_stream(scenario, user_text, ml_score):
                yield chunk


# ── Result extraction helper ──────────────────────────────────────────────────

def _extract_result_json(full_text: str, fallback_score: float, scenario: dict) -> dict:
    """
    Parses the final JSON line from the Gemini response.
    Falls back gracefully if parsing fails.
    """
    # Strip markdown code fences Gemini sometimes wraps JSON in
    clean = re.sub(r"```(?:json)?\s*|\s*```", " ", full_text)

    # Try every line in reverse for a JSON object with merit_score
    lines = clean.strip().split("\n")
    for line in reversed(lines):
        line = line.strip()
        if line.startswith("{") and "merit_score" in line:
            try:
                return json.loads(line)
            except json.JSONDecodeError:
                pass

    # Broader regex — handles multi-key objects spanning one line
    match = re.search(r'\{[^{}]*"merit_score"\s*:\s*[\d.]+[^{}]*\}', clean)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass

    # Last resort — pull just the score number
    score_match = re.search(r'"merit_score"\s*:\s*([\d.]+)', clean)
    score = float(score_match.group(1)) if score_match else fallback_score

    return {
        "merit_score": round(score, 1),
        "captain_decision": scenario.get("captain_decision", "")[:120],
        "summary": f"Decision evaluated with score {score:.1f}/100.",
    }
