import joblib
import numpy as np
import pandas as pd
from pathlib import Path

_model = None

def get_model():
    global _model
    if _model is None:
        _model = joblib.load(Path(__file__).parent / "model.pkl")
    return _model

FEATURES = ['over_number','wickets_lost','current_run_rate','required_run_rate',
            'bowler_economy','bowler_overs_done','match_phase','batting_team_score',
            'target','decision_type','pressure_index']

def predict_merit(features: dict) -> float:
    df = pd.DataFrame([features])
    for c in FEATURES:
        if c not in df.columns:
            df[c] = 0
    return float(np.clip(get_model().predict(df[FEATURES])[0], 0, 100))
