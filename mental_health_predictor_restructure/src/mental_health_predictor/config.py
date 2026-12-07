from pathlib import Path

# Project root: the directory containing artifacts/, data/, and frontend/.
PROJECT_ROOT = Path(__file__).resolve().parents[2]
MODEL_PATH = PROJECT_ROOT / "artifacts" / "Mental_Health_Final_Model.pkl"

# These are the 10 most frequent countries used by the training notebook.
TOP_COUNTRIES = [
    "Canada", "USA", "India", "Australia", "UK",
    "Germany", "France", "Mexico", "Turkey", "Other",
]
