import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.metrics import r2_score
import xgboost as xgb
import joblib
from pathlib import Path

df = pd.read_csv(Path(__file__).parent.parent / "data" / "ipl_dataset.csv")
FEATURES = ['over_number','wickets_lost','current_run_rate','required_run_rate',
            'bowler_economy','bowler_overs_done','match_phase','batting_team_score',
            'target','decision_type','pressure_index']
X = df[FEATURES]
y = df['merit_score']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
model = xgb.XGBRegressor(n_estimators=200, max_depth=6, learning_rate=0.1, subsample=0.8, random_state=42)
model.fit(X_train, y_train)
score = r2_score(y_test, model.predict(X_test))
print(f"R2 score: {score:.4f}")
joblib.dump(model, Path(__file__).parent / "model.pkl")
print("Model saved.")
