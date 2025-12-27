import pickle
import numpy as np
import os
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
os.makedirs(DATA_DIR, exist_ok=True)

MODEL_PATH = os.path.join(DATA_DIR, "trained_model.pkl")


class EnsembleModel:
    def __init__(self):
        self.rf = RandomForestRegressor(n_estimators=10, random_state=42)
        self.lr = LinearRegression()

        # Dummy training data (SAFE DEMO DATA)
        X_train = np.array([
            [1, 3, 3],
            [5, 8, 5],
            [2, 4, 3],
            [8, 10, 5],
            [0, 2, 1],
            [3, 5, 4],
            [7, 9, 5],
            [4, 6, 4]
        ])
        y_train = np.array([50, 95, 60, 92, 30, 75, 88, 80])

        self.rf.fit(X_train, y_train)
        self.lr.fit(X_train, y_train)

    def predict(self, X):
        rf_pred = self.rf.predict(X)
        lr_pred = self.lr.predict(X)
        return (rf_pred + lr_pred) / 2


class AIModel:
    def __init__(self):
        self.model = None
        self.load_or_create_model()

    def load_or_create_model(self):
        """Safe model loader with fallback"""
        if os.path.exists(MODEL_PATH):
            try:
                with open(MODEL_PATH, "rb") as f:
                    self.model = pickle.load(f)
                print("✅ ML model loaded successfully")
                return
            except Exception as e:
                print("⚠️ Model corrupted. Recreating model...", e)

        # Create new model if missing or corrupted
        self.model = EnsembleModel()
        with open(MODEL_PATH, "wb") as f:
            pickle.dump(self.model, f)
        print("✅ New ML model created and saved")

    def predict(self, experience, skills_count, education_score):
        X = np.array([[experience, skills_count, education_score]])
        score = self.model.predict(X)[0]
        return float(max(0, min(100, score)))


# Global instance (SAFE)
ai_model = AIModel()


def predict_candidate_score(experience, skills, education_level):
    return ai_model.predict(experience, skills, education_level)
