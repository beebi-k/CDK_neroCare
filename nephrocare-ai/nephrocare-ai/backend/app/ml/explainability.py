"""Per-prediction explanations using SHAP (model-agnostic, run on the full pipeline),
with a simple occlusion fallback if SHAP is unavailable or fails."""
from __future__ import annotations

import logging

import numpy as np
import pandas as pd

from app.ml.preprocessing import FEATURE_NAMES, FEATURE_SPECS

log = logging.getLogger("nephrocare.ml")
_LABELS = {f["name"]: f["label"] for f in FEATURE_SPECS}


def _positive_proba(pipeline):
    return lambda X: pipeline.predict_proba(pd.DataFrame(X, columns=FEATURE_NAMES))[:, 1]


def shap_values(pipeline, background: pd.DataFrame, X: pd.DataFrame) -> np.ndarray:
    import shap

    bg = background.fillna(background.median())
    masker = shap.maskers.Independent(bg.values, max_samples=100)
    explainer = shap.Explainer(_positive_proba(pipeline), masker, feature_names=FEATURE_NAMES)
    filled = X.fillna(background.median())
    return np.asarray(explainer(filled.values).values)


def occlusion_values(pipeline, background: pd.DataFrame, X: pd.DataFrame) -> np.ndarray:
    med = background.median()
    filled = X.fillna(med)
    base = pipeline.predict_proba(filled)[:, 1]
    out = np.zeros((len(filled), len(FEATURE_NAMES)))
    for j, name in enumerate(FEATURE_NAMES):
        alt = filled.copy()
        alt[name] = med[name]
        out[:, j] = base - pipeline.predict_proba(alt)[:, 1]
    return out


def explain_instance(bundle: dict, X: pd.DataFrame, top_k: int = 8) -> tuple[list[dict], str]:
    pipeline, background = bundle["pipeline"], bundle["background"]
    method = "shap"
    try:
        values = shap_values(pipeline, background, X)[0]
    except Exception as exc:  # noqa: BLE001
        log.warning("SHAP failed (%s); using occlusion fallback", exc)
        method = "occlusion"
        values = occlusion_values(pipeline, background, X)[0]
    row = X.iloc[0]
    items = []
    for j, name in enumerate(FEATURE_NAMES):
        raw = row[name]
        items.append(
            {
                "feature": name,
                "label": _LABELS[name],
                "value": None if pd.isna(raw) else float(raw),
                "contribution": float(values[j]),
                "direction": "increases_risk" if values[j] > 0 else "decreases_risk",
            }
        )
    items.sort(key=lambda d: abs(d["contribution"]), reverse=True)
    return items[:top_k], method


def global_importance(pipeline, background: pd.DataFrame, X_sample: pd.DataFrame) -> list[dict]:
    """Mean |SHAP| per feature on a sample (stored in metrics at training time)."""
    try:
        vals = np.abs(shap_values(pipeline, background, X_sample)).mean(axis=0)
    except Exception:  # noqa: BLE001
        vals = np.abs(occlusion_values(pipeline, background, X_sample)).mean(axis=0)
    out = [{"feature": n, "label": _LABELS[n], "mean_abs_shap": float(v)} for n, v in zip(FEATURE_NAMES, vals)]
    return sorted(out, key=lambda d: d["mean_abs_shap"], reverse=True)
