from __future__ import annotations

import threading
from pathlib import Path

import joblib

from app.core.exceptions import ServiceUnavailableError

ARTIFACT_DIR = Path(__file__).resolve().parent / "artifacts"
MODEL_PATH = ARTIFACT_DIR / "ckd_model.joblib"

_lock = threading.Lock()
_bundle: dict | None = None


def load_bundle(force: bool = False) -> dict:
    """Load the saved {pipeline, feature_names, model_name, metrics, background, ...} bundle once."""
    global _bundle
    with _lock:
        if _bundle is None or force:
            if not MODEL_PATH.exists():
                raise ServiceUnavailableError(
                    "The CKD screening model has not been trained yet. "
                    "Run `python -m app.ml.train` in the backend folder."
                )
            _bundle = joblib.load(MODEL_PATH)
        return _bundle


def model_available() -> bool:
    return MODEL_PATH.exists()


def get_model_info() -> dict:
    b = load_bundle()
    return {
        "model_name": b["model_name"],
        "model_version": b["model_version"],
        "trained_at": b["trained_at"],
        "data_source": b["data_source"],
        "data_note": b["data_note"],
        "metrics": b["metrics"],
        "cv_comparison": b.get("comparison", []),
    }
