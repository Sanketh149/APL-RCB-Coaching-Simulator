from datetime import datetime
from sqlalchemy import (
    create_engine, Column, Integer, String, Float, DateTime,
    ForeignKey, Text, Boolean
)
from sqlalchemy.orm import declarative_base, sessionmaker, relationship

DATABASE_URL = "sqlite:///./rcb_simulator.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    display_name = Column(String, nullable=False)
    total_merit_score = Column(Float, default=0.0)
    decisions_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    current_streak = Column(Integer, default=0)
    best_streak = Column(Integer, default=0)
    badges = Column(Text, default="[]")

    decisions = relationship("Decision", back_populates="user")


class Scenario(Base):
    __tablename__ = "scenarios"

    id = Column(Integer, primary_key=True, index=True)
    match_phase = Column(String, nullable=False)       # powerplay / middle / death
    over_number = Column(Integer, nullable=False)
    wickets = Column(Integer, nullable=False)
    run_rate = Column(Float, nullable=False)
    required_rate = Column(Float, nullable=False)
    bowler_economy = Column(Float, nullable=False)
    situation_description = Column(Text, nullable=False)
    captain_decision = Column(String, nullable=False)
    correct_reasoning = Column(Text, nullable=False)
    decision_type = Column(String, nullable=False)     # bowling_change / field_change / batting_strategy

    decisions = relationship("Decision", back_populates="scenario")


class Decision(Base):
    __tablename__ = "decisions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    scenario_id = Column(Integer, ForeignKey("scenarios.id"), nullable=False)
    user_text = Column(Text, nullable=False)
    merit_score = Column(Float, nullable=False)
    agent_reasoning = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="decisions")
    scenario = relationship("Scenario", back_populates="decisions")


class Challenge(Base):
    __tablename__ = "challenges"

    id = Column(Integer, primary_key=True, index=True)
    token = Column(String, unique=True, index=True, nullable=False)
    creator_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    scenario_id = Column(Integer, ForeignKey("scenarios.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    creator = relationship("User", foreign_keys=[creator_id])
    scenario = relationship("Scenario")
    entries = relationship("ChallengeEntry", back_populates="challenge")


class ChallengeEntry(Base):
    __tablename__ = "challenge_entries"

    id = Column(Integer, primary_key=True, index=True)
    challenge_id = Column(Integer, ForeignKey("challenges.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    user_text = Column(Text, nullable=False)
    merit_score = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    challenge = relationship("Challenge", back_populates="entries")
    user = relationship("User", foreign_keys=[user_id])


class Tournament(Base):
    __tablename__ = "tournaments"

    id = Column(Integer, primary_key=True, index=True)
    week_number = Column(Integer, unique=True, nullable=False)
    title = Column(String, nullable=False)
    scenario_ids = Column(Text, nullable=False)  # JSON list of ints
    starts_at = Column(DateTime, nullable=False)
    ends_at = Column(DateTime, nullable=False)

    entries = relationship("TournamentEntry", back_populates="tournament")


class TournamentEntry(Base):
    __tablename__ = "tournament_entries"

    id = Column(Integer, primary_key=True, index=True)
    tournament_id = Column(Integer, ForeignKey("tournaments.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    total_score = Column(Float, default=0.0)
    decisions_completed = Column(Integer, default=0)
    submitted_scenario_ids = Column(Text, default="[]")  # JSON list tracking which scenarios done
    created_at = Column(DateTime, default=datetime.utcnow)

    tournament = relationship("Tournament", back_populates="entries")
    user = relationship("User", foreign_keys=[user_id])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_tables():
    Base.metadata.create_all(bind=engine)
