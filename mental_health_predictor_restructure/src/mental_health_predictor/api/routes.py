from fastapi import APIRouter

from mental_health_predictor.api.schemas import StudentData, PredictionResponse
from mental_health_predictor.services.prediction_service import prediction_service

router = APIRouter()


@router.get("/")
def health_check():
    return {"message": "Mental Health Predictor API is running"}


@router.post("/predict", response_model=PredictionResponse)
def predict(data: StudentData):
    score = prediction_service.predict(data)
    return PredictionResponse(prediction_mental_health_score=score)
