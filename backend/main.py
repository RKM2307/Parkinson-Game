from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import joblib
import numpy as np
import os

app = FastAPI(title="Parkinson's Assessment API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load models (if available)
MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
motor_model = None
scaler = None

try:
    motor_model = joblib.load(os.path.join(MODEL_DIR, "motor_model.pkl"))
    scaler = joblib.load(os.path.join(MODEL_DIR, "scaler.pkl"))
    print("✅ Models loaded successfully")
except Exception as e:
    print(f"⚠️  Models not found — run train_models.py first: {e}")

FEATURE_ORDER = [
    "accuracy",
    "miss_count",
    "tap_speed",
    "mean_iti",
    "sd_rt",
    "mean_rt"
]

LABELS = ["Healthy", "Mild Parkinson's", "Severe Parkinson's"]


from pydantic import BaseModel
from typing import List


class FeatureInput(BaseModel):
    accuracy: float
    miss_count: int
    tap_speed: float
    mean_iti: float
    sd_rt: float
    mean_rt: float


class PredictionOutput(BaseModel):
    motor_prediction: int
    motor_label: str
    motor_probabilities: List[float]
    fused_prediction: int
    fused_label: str
    fused_probabilities: List[float]
    confidence: float


@app.post("/predict", response_model=PredictionOutput)
def predict(data: FeatureInput):
    if motor_model is None or scaler is None:
        raise Exception("Models not loaded. Run python models/train_models.py first.")

    vec = np.array([[getattr(data, f) for f in FEATURE_ORDER]])
    vec_scaled = scaler.transform(vec)

    motor_probs = motor_model.predict_proba(vec_scaled)[0]
    motor_pred = int(np.argmax(motor_probs))

    return PredictionOutput(
    motor_prediction=motor_pred,
    motor_label=LABELS[motor_pred],
    motor_probabilities=motor_probs.tolist(),
    fused_prediction=motor_pred,
    fused_label=LABELS[motor_pred],
    fused_probabilities=motor_probs.tolist(),
    confidence=float(motor_probs[motor_pred])
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "models_loaded": motor_model is not None
    }
