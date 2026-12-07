"""Backward-compatible entry point for deployments using `uvicorn main:app`."""
import sys
from pathlib import Path

SRC_DIR = Path(__file__).resolve().parent / "src"
sys.path.insert(0, str(SRC_DIR))

from mental_health_predictor.api.main import app  # noqa: E402
