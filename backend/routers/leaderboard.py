from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import User, get_db

router = APIRouter(prefix="/leaderboard", tags=["leaderboard"])


class LeaderboardEntry(BaseModel):
    rank: int
    id: int
    display_name: str
    total_merit_score: float
    decisions_count: int
    average_merit_score: float

    class Config:
        from_attributes = True


@router.get("/", response_model=list[LeaderboardEntry])
def get_leaderboard(db: Session = Depends(get_db)):
    users = (
        db.query(User)
        .filter(User.decisions_count > 0)
        .order_by(User.total_merit_score.desc())
        .limit(20)
        .all()
    )

    result = []
    for rank, user in enumerate(users, start=1):
        avg = (
            user.total_merit_score / user.decisions_count
            if user.decisions_count > 0
            else 0.0
        )
        result.append(
            LeaderboardEntry(
                rank=rank,
                id=user.id,
                display_name=user.display_name,
                total_merit_score=round(user.total_merit_score, 1),
                decisions_count=user.decisions_count,
                average_merit_score=round(avg, 1),
            )
        )
    return result
