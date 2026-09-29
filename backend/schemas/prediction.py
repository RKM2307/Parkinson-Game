from pydantic import BaseModel
from typing import List


class FeatureInput(BaseModel):
    mean_rt: float
    sd_rt: float
    accuracy: float
    miss_count: int
    tap_speed: float
    mean_iti: float
    sd_iti: float
    tremor_index: float
    path_deviation: float
    smoothness: float


class PredictionOutput(BaseModel):
    motor_prediction: int
    motor_label: str
    motor_probabilities: List[float]
    fused_prediction: int
    fused_label: str
    fused_probabilities: List[float]
    confidence: float
