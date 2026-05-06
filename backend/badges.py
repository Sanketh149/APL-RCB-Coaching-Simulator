"""
Badge computation logic for RCB Coaching Simulator.
"""

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from database import User, Decision


def compute_badges(user, decisions: list) -> list[str]:
    """
    Compute which badges the user has earned.

    Badge rules:
    - powerplay_specialist  : 3+ powerplay decisions with score >= 70
    - death_over_ace        : 3+ death over decisions with score >= 70
    - tactical_genius       : any single decision score >= 90
    - consistent_coach      : 5+ decisions all scoring >= 60
    - century_club          : total_merit_score >= 100
    - on_fire               : current_streak >= 3
    """
    earned: list[str] = []

    # powerplay_specialist
    powerplay_high = [
        d for d in decisions
        if getattr(d.scenario, "match_phase", "").lower() == "powerplay"
        and d.merit_score >= 70
    ]
    if len(powerplay_high) >= 3:
        earned.append("powerplay_specialist")

    # death_over_ace
    death_high = [
        d for d in decisions
        if getattr(d.scenario, "match_phase", "").lower() == "death"
        and d.merit_score >= 70
    ]
    if len(death_high) >= 3:
        earned.append("death_over_ace")

    # tactical_genius
    if any(d.merit_score >= 90 for d in decisions):
        earned.append("tactical_genius")

    # consistent_coach
    if len(decisions) >= 5 and all(d.merit_score >= 60 for d in decisions):
        earned.append("consistent_coach")

    # century_club
    if getattr(user, "total_merit_score", 0) >= 100:
        earned.append("century_club")

    # on_fire
    if getattr(user, "current_streak", 0) >= 3:
        earned.append("on_fire")

    return earned
