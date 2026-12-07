from mental_health_predictor.api.schemas import StudentData


def test_student_data_accepts_valid_payload():
    payload = StudentData(
        age=21,
        gender="Male",
        country="India",
        academic_level="Undergraduate",
        most_used_platform="Instagram",
        purpose_of_use="Education",
        avg_daily_usage_hours=4.5,
        daily_unlocks=25,
        study_hours=5,
        physical_activity_hours=1,
        sleep_hours_per_night=7,
        stress_level="Medium",
    )
    assert payload.age == 21
