import numpy as np
import pandas as pd
from pathlib import Path

np.random.seed(42)
N = 1200

over_number = np.random.randint(1, 21, N)
match_phase = np.where(over_number <= 6, 0, np.where(over_number <= 15, 1, 2))
wickets_lost = np.clip(np.random.poisson(2.5, N), 0, 10)
batting_team_score = (over_number * 8 + np.random.normal(0, 15, N)).clip(0, 250).astype(int)
target = np.where(np.random.rand(N) > 0.5, 0, np.random.randint(130, 220, N))
required_run_rate = np.where(target == 0, 0, ((target - batting_team_score) / ((20 - over_number + 1) * 6 / 6)).clip(0, 20))
current_run_rate = (batting_team_score / (over_number * 6 / 6)).clip(0, 15)
bowler_economy = np.random.uniform(3, 16, N)
bowler_overs_done = np.random.randint(0, 5, N)
decision_type = np.random.randint(0, 3, N)
pressure_index = np.where(current_run_rate == 0, 2.5, (required_run_rate / current_run_rate.clip(0.1)).clip(0, 5))

def compute_merit(i):
    score = 50
    dt = decision_type[i]
    if dt == 0:
        if bowler_economy[i] > 10 and bowler_overs_done[i] >= 2:
            score += 30
        elif bowler_economy[i] < 6 and bowler_overs_done[i] < 4:
            score -= 20
        if match_phase[i] == 2 and wickets_lost[i] <= 3:
            score += 15
    elif dt == 1:
        if match_phase[i] == 0 and wickets_lost[i] == 0:
            score += 20
        if required_run_rate[i] > 12 and match_phase[i] == 2:
            score += 25
    elif dt == 2:
        if pressure_index[i] > 1.5 and wickets_lost[i] < 5:
            score += 25
        if wickets_lost[i] >= 7:
            score += 20
    if wickets_lost[i] >= 10:
        score = 0
    return float(np.clip(score + np.random.normal(0, 5), 0, 100))

merit_scores = [compute_merit(i) for i in range(N)]

df = pd.DataFrame({
    'over_number': over_number,
    'wickets_lost': wickets_lost,
    'current_run_rate': current_run_rate.round(2),
    'required_run_rate': required_run_rate.round(2),
    'bowler_economy': bowler_economy.round(2),
    'bowler_overs_done': bowler_overs_done,
    'match_phase': match_phase,
    'batting_team_score': batting_team_score,
    'target': target,
    'decision_type': decision_type,
    'pressure_index': pressure_index.round(3),
    'merit_score': [round(m, 2) for m in merit_scores]
})

out = Path(__file__).parent.parent / "data" / "ipl_dataset.csv"
out.parent.mkdir(exist_ok=True)
df.to_csv(out, index=False)
print(f"Generated {len(df)} rows -> {out}")
