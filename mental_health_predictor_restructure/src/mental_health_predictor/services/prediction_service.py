import joblib
import pandas as pd

from mental_health_predictor.config import MODEL_PATH, TOP_COUNTRIES


class PredictionService:
    """Loads the trained sklearn pipeline and generates predictions."""

    def __init__(self) -> None:
        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                f"Model artifact not found at {MODEL_PATH}. "
                "Run the training notebook or place the trained model there."
            )
        self.model = joblib.load(MODEL_PATH)

    def predict(self, data) -> float:
        country_group = data.country if data.country in TOP_COUNTRIES else "Other"

        input_row = pd.DataFrame([{
            "Age": data.age,
            "Gender": data.gender,
            "Country": data.country,
            "Academic_Level": data.academic_level,
            "Most_Used_Platform": data.most_used_platform,
            "Purpose_Of_Use": data.purpose_of_use,
            "Avg_Daily_Usage_Hours": data.avg_daily_usage_hours,
            "Daily_Unlocks": data.daily_unlocks,
            "Study_Hours": data.study_hours,
            "Physical_Activity_Hours": data.physical_activity_hours,
            "Sleep_Hours_Per_Night": data.sleep_hours_per_night,
            "Stress_Level": data.stress_level,
            "grouped_countries": country_group,
        }])

        prediction = self.model.predict(input_row)[0]
        return round(float(prediction), 2)


# Load once when the application starts importing this service.
prediction_service = PredictionService()
