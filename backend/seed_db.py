"""
Database seeder — creates all tables and populates scenarios from scenarios_data.py.

Usage:
    python seed_db.py
"""

import sys
from pathlib import Path

# Ensure project root is on sys.path when run directly
sys.path.insert(0, str(Path(__file__).parent))

from database import SessionLocal, create_tables, Scenario
from scenarios_data import SCENARIOS


def seed():
    print("Creating tables...")
    create_tables()

    db = SessionLocal()
    try:
        existing = db.query(Scenario).count()
        if existing >= len(SCENARIOS):
            print(f"Database already has {existing} scenarios — skipping seed.")
            return

        # Clear existing scenarios to avoid partial duplicates
        if existing > 0:
            db.query(Scenario).delete()
            db.commit()
            print(f"Cleared {existing} existing scenarios.")

        scenarios_to_insert = [Scenario(**s) for s in SCENARIOS]
        db.bulk_save_objects(scenarios_to_insert)
        db.commit()
        print(f"Seeded {len(SCENARIOS)} scenarios successfully.")

        # Verify
        count = db.query(Scenario).count()
        print(f"Total scenarios in DB: {count}")

        # Print summary
        from collections import Counter
        phases = Counter(s["match_phase"] for s in SCENARIOS)
        dtypes = Counter(s["decision_type"] for s in SCENARIOS)
        print("\nScenario breakdown by phase:")
        for phase, n in phases.items():
            print(f"  {phase}: {n}")
        print("\nScenario breakdown by decision type:")
        for dt, n in dtypes.items():
            print(f"  {dt}: {n}")

    except Exception as e:
        db.rollback()
        print(f"Seed failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
