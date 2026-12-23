"""Feature definitions, preprocessing pipeline and a clearly-labelled synthetic dataset generator.

Single source of truth for model inputs: the API schema, the React form (via /predictions/model-info)
and the training script all read FEATURE_SPECS.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

FEATURE_SPECS: list[dict] = [
    {"name": "age", "label": "Age", "unit": "years", "type": "number", "min": 1, "max": 110, "required": True},
    {"name": "systolic_bp", "label": "Systolic blood pressure", "unit": "mmHg", "type": "number", "min": 70, "max": 250, "required": False},
    {"name": "albumin", "label": "Urine albumin (dipstick grade 0-5)", "unit": "grade", "type": "number", "min": 0, "max": 5, "required": False},
    {"name": "blood_glucose", "label": "Random blood glucose", "unit": "mg/dL", "type": "number", "min": 40, "max": 600, "required": False},
    {"name": "blood_urea", "label": "Blood urea", "unit": "mg/dL", "type": "number", "min": 5, "max": 300, "required": True},
    {"name": "serum_creatinine", "label": "Serum creatinine", "unit": "mg/dL", "type": "number", "min": 0.2, "max": 25, "required": True},
    {"name": "sodium", "label": "Sodium", "unit": "mmol/L", "type": "number", "min": 100, "max": 170, "required": False},
    {"name": "potassium", "label": "Potassium", "unit": "mmol/L", "type": "number", "min": 2, "max": 8, "required": False},
    {"name": "hemoglobin", "label": "Hemoglobin", "unit": "g/dL", "type": "number", "min": 3, "max": 20, "required": True},
    {"name": "hypertension", "label": "History of hypertension", "unit": "", "type": "binary", "required": False},
    {"name": "diabetes_mellitus", "label": "Diabetes mellitus", "unit": "", "type": "binary", "required": False},
    {"name": "anemia", "label": "Anemia", "unit": "", "type": "binary", "required": False},
    {"name": "pedal_edema", "label": "Swelling of feet (pedal edema)", "unit": "", "type": "binary", "required": False},
    {"name": "poor_appetite", "label": "Poor appetite", "unit": "", "type": "binary", "required": False},
]
FEATURE_NAMES: list[str] = [f["name"] for f in FEATURE_SPECS]
NUMERIC_FEATURES = [f["name"] for f in FEATURE_SPECS if f["type"] == "number"]
BINARY_FEATURES = [f["name"] for f in FEATURE_SPECS if f["type"] == "binary"]
TARGET = "class"  # 1 = CKD, 0 = not CKD


def to_dataframe(rows: list[dict]) -> pd.DataFrame:
    """Order columns, encode booleans/yes-no as 0/1, leave missing as NaN (imputed inside the pipeline)."""
    df = pd.DataFrame(rows)
    for name in FEATURE_NAMES:
        if name not in df.columns:
            df[name] = np.nan
    df = df[FEATURE_NAMES].copy()
    for name in BINARY_FEATURES:
        df[name] = df[name].map(
            lambda v: np.nan if v is None or (isinstance(v, float) and np.isnan(v))
            else (1.0 if str(v).strip().lower() in {"1", "true", "yes", "y", "1.0"} else 0.0)
        )
    return df.apply(pd.to_numeric, errors="coerce").astype(float)


def build_pipeline(classifier) -> Pipeline:
    """Imputer + scaler + classifier. Fitted only on training folds, so no data leakage."""
    return Pipeline(
        [
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            ("clf", classifier),
        ]
    )


def load_and_clean_csv(path: str) -> pd.DataFrame:
    """Load a real dataset (e.g. the UCI Chronic Kidney Disease CSV) already renamed to FEATURE_NAMES + 'class'.

    Cleans label strings ('ckd', 'ckd\\t', 'notckd'), maps yes/no / present/abnormal to 1/0,
    drops duplicates and rows without a label.
    """
    df = pd.read_csv(path)
    df.columns = [c.strip().lower() for c in df.columns]
    if TARGET not in df.columns:
        raise ValueError(f"CSV must contain a '{TARGET}' column")
    label = df[TARGET].astype(str).str.strip().str.lower()
    df[TARGET] = label.map({"ckd": 1, "notckd": 0, "1": 1, "0": 0, "yes": 1, "no": 0})
    df = df.dropna(subset=[TARGET])
    df[TARGET] = df[TARGET].astype(int)
    missing = [c for c in FEATURE_NAMES if c not in df.columns]
    if missing:
        raise ValueError(f"CSV is missing required columns: {missing}")
    X = to_dataframe(df[FEATURE_NAMES].to_dict("records"))
    out = pd.concat([X, df[TARGET].reset_index(drop=True)], axis=1)
    return out.drop_duplicates().reset_index(drop=True)


def generate_synthetic_dataset(n: int = 1500, seed: int = 42) -> pd.DataFrame:
    """SYNTHETIC development data - NOT real patients. Used only so the pipeline runs end to end
    when no real dataset is supplied. Metrics computed on it say nothing about clinical performance."""
    rng = np.random.default_rng(seed)
    y = rng.binomial(1, 0.5, n)
    rows = []
    for label in y:
        if label == 1:
            early = rng.random() < 0.30  # mild / early CKD overlaps with healthy range
            r = {
                "age": rng.normal(56, 14),
                "systolic_bp": rng.normal(134 if early else 144, 18),
                "albumin": rng.choice([0, 1, 2, 3, 4], p=[.30, .30, .22, .12, .06] if early else [.12, .18, .26, .26, .18]),
                "blood_glucose": rng.normal(135 if early else 150, 55),
                "blood_urea": rng.normal(46, 13) if early else rng.gamma(4.0, 18),
                "serum_creatinine": rng.normal(1.6, 0.4) if early else rng.gamma(2.2, 1.9),
                "sodium": rng.normal(137 if early else 135, 5),
                "potassium": rng.normal(4.5 if early else 4.9, 0.8),
                "hemoglobin": rng.normal(12.6, 1.6) if early else rng.normal(10.3, 2.1),
                "hypertension": rng.random() < (.45 if early else .65),
                "diabetes_mellitus": rng.random() < (.30 if early else .42),
                "anemia": rng.random() < (.20 if early else .48),
                "pedal_edema": rng.random() < (.15 if early else .38),
                "poor_appetite": rng.random() < (.15 if early else .42),
            }
        else:
            r = {
                "age": rng.normal(46, 15),
                "systolic_bp": rng.normal(123, 14),
                "albumin": rng.choice([0, 1, 2, 3, 4], p=[.80, .12, .05, .02, .01]),
                "blood_glucose": rng.normal(112, 32),
                "blood_urea": rng.normal(30, 10),
                "serum_creatinine": rng.normal(0.95, 0.25),
                "sodium": rng.normal(139, 3.5),
                "potassium": rng.normal(4.2, 0.5),
                "hemoglobin": rng.normal(14.0, 1.7),
                "hypertension": rng.random() < .14,
                "diabetes_mellitus": rng.random() < .11,
                "anemia": rng.random() < .07,
                "pedal_edema": rng.random() < .04,
                "poor_appetite": rng.random() < .06,
            }
        rows.append(r)
    df = pd.DataFrame(rows)
    for spec in FEATURE_SPECS:
        if spec["type"] == "number":
            df[spec["name"]] = df[spec["name"]].clip(spec["min"], spec["max"])
            df[spec["name"]] = df[spec["name"]].round(2)
            mask = rng.random(n) < 0.05  # 5 % missing values, like real clinical data
            df.loc[mask, spec["name"]] = np.nan
        else:
            df[spec["name"]] = df[spec["name"]].astype(float)
    flip = rng.random(n) < 0.03  # 3 % label noise
    y = np.where(flip, 1 - y, y)
    df[TARGET] = y
    return df
