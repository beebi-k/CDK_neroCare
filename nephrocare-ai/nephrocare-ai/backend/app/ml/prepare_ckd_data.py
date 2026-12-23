"""Convert the public UCI "Chronic Kidney Disease" file into the CSV that `python -m app.ml.train --data` expects.

Usage (from the backend folder, venv active):

    python -m app.ml.prepare_ckd_data --input kidney_disease.csv --output data/ckd_training.csv
    python -m app.ml.train --data data/ckd_training.csv

Accepted inputs: the UCI download's `.arff` file, the UCI / Kaggle `kidney_disease.csv` (columns id, age, bp, sg, al, ... classification) or any CSV with the
long column names (Age, Blood Pressure, Albumin, Blood Urea, Class ...). Missing values may be blank or "?".

What it does, and why:
* Cleans the file's known quirks: tabs and spaces inside values ("\\tyes", "ckd\\t", "\\t?"), "?" for missing.
* Renames columns to the model's feature names and encodes yes/no as 1/0; appetite "poor" -> 1 (poor_appetite), "good" -> 0.
* Label: ckd -> 1, notckd -> 0. Anything else is dropped.
* Values outside the ranges the API accepts (see FEATURE_SPECS) are blanked, not kept. The UCI file contains a few
  entry errors (for example sodium 4.5, potassium 39 and 47) that would otherwise distort training.
* Blood pressure: the UCI `bp` column has a median of 80, which looks like DIASTOLIC pressure, but this app's model
  takes SYSTOLIC pressure. Feeding diastolic numbers into a systolic input would make real predictions wrong.
  Default (--bp constant) therefore writes the same value for every row, so the model learns nothing from blood
  pressure and an entered systolic value has no effect on the result. Use --bp as-is only if you are sure your data's
  column really is systolic.

The output is only as good as the input file. Read the caveats printed at the end.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

import numpy as np
import pandas as pd

from app.ml.preprocessing import FEATURE_SPECS, FEATURE_NAMES, TARGET

# accepted source column names (lower-cased) -> model feature name
ALIASES: dict[str, str] = {
    "age": "age",
    "bp": "systolic_bp", "blood pressure": "systolic_bp",
    "al": "albumin", "albumin": "albumin",
    "bgr": "blood_glucose", "blood glucose random": "blood_glucose",
    "bu": "blood_urea", "blood urea": "blood_urea",
    "sc": "serum_creatinine", "serum creatinine": "serum_creatinine",
    "sod": "sodium", "sodium": "sodium",
    "pot": "potassium", "potassium": "potassium",
    "hemo": "hemoglobin", "hemoglobin": "hemoglobin",
    "htn": "hypertension", "hypertension": "hypertension",
    "dm": "diabetes_mellitus", "diabetes mellitus": "diabetes_mellitus",
    "ane": "anemia", "anemia": "anemia",
    "pe": "pedal_edema", "pedal edema": "pedal_edema",
    "appet": "poor_appetite", "appetite": "poor_appetite",
    "classification": TARGET, "class": TARGET,
}
YES = {"yes", "y", "1", "true", "present", "abnormal", "poor"}
NO = {"no", "n", "0", "false", "notpresent", "normal", "good"}
CONSTANT_BP = 120.0


def _clean_text(v):
    if v is None or (isinstance(v, float) and np.isnan(v)):
        return np.nan
    s = str(v).replace("\t", " ").strip().lower()
    return np.nan if s in {"", "?", "nan", "na", "n/a", "none"} else s


def convert(raw: pd.DataFrame, bp_mode: str = "constant") -> tuple[pd.DataFrame, dict]:
    """Return (model-ready DataFrame, report). Pure function so it can be unit-tested."""
    if bp_mode not in {"constant", "as-is"}:
        raise ValueError("bp_mode must be 'constant' or 'as-is'")
    report: dict = {"rows_in": len(raw)}

    df = raw.copy()
    df.columns = [str(c).strip().lower() for c in df.columns]
    df = df.rename(columns={c: ALIASES[c] for c in df.columns if c in ALIASES})
    df = df.loc[:, ~df.columns.duplicated()]

    absent = [c for c in FEATURE_NAMES + [TARGET] if c not in df.columns]
    if absent:
        raise ValueError(f"Input file has no column for: {absent}")

    df = df[FEATURE_NAMES + [TARGET]].apply(lambda col: col.map(_clean_text))

    # label
    lab = df[TARGET].map(lambda s: 0 if isinstance(s, str) and s.startswith("not") else (1 if isinstance(s, str) and s.startswith("ckd") else np.nan))
    report["rows_without_valid_label"] = int(lab.isna().sum())
    df[TARGET] = lab
    df = df.dropna(subset=[TARGET])
    df[TARGET] = df[TARGET].astype(int)

    # binary features
    for spec in FEATURE_SPECS:
        name = spec["name"]
        if spec["type"] == "binary":
            df[name] = df[name].map(lambda s: np.nan if not isinstance(s, str) else (1.0 if s in YES else (0.0 if s in NO else np.nan)))

    # numeric features, with range validation identical to the API's
    blanked: dict[str, int] = {}
    for spec in FEATURE_SPECS:
        if spec["type"] != "number":
            continue
        name = spec["name"]
        if name == "systolic_bp" and bp_mode == "constant":
            continue  # column is replaced below, so range-checking it would only produce misleading noise
        df[name] = pd.to_numeric(df[name], errors="coerce")
        bad = (df[name] < spec["min"]) | (df[name] > spec["max"])
        if int(bad.sum()):
            blanked[name] = int(bad.sum())
            df.loc[bad, name] = np.nan
    report["out_of_range_blanked"] = blanked

    if bp_mode == "constant":
        df["systolic_bp"] = CONSTANT_BP
    report["bp_mode"] = bp_mode

    df = df.drop_duplicates().reset_index(drop=True)
    report["rows_out"] = len(df)
    report["class_counts"] = {int(k): int(v) for k, v in df[TARGET].value_counts().items()}
    report["missing_per_column"] = {c: int(n) for c, n in df[FEATURE_NAMES].isna().sum().items() if n}
    return df[FEATURE_NAMES + [TARGET]], report


def read_arff(path: str) -> pd.DataFrame:
    """Minimal reader for the UCI .arff files (attribute names from @attribute lines, comma-separated data after @data)."""
    import csv

    names: list[str] = []
    rows: list[list[str]] = []
    in_data = False
    with open(path, encoding="utf-8", errors="replace", newline="") as fh:
        for line in fh:
            t = line.strip()
            if not t or t.startswith("%"):
                continue
            low = t.lower()
            if low.startswith("@attribute"):
                names.append(t.split(None, 2)[1].strip("'\""))
            elif low.startswith("@data"):
                in_data = True
            elif in_data and not t.startswith("@"):
                rows.append(next(csv.reader([t])))
    if not names or not rows:
        raise ValueError("Could not read attributes/data from the .arff file")
    width = len(names)
    rows = [(r + [""] * width)[:width] for r in rows]
    return pd.DataFrame(rows, columns=names, dtype=str)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--input", required=True, help="UCI .arff file, or the UCI/Kaggle kidney_disease.csv (or compatible)")
    ap.add_argument("--output", default="data/ckd_training.csv")
    ap.add_argument("--bp", choices=["constant", "as-is"], default="constant",
                    help="how to treat the UCI 'bp' column (default: constant = ignore it, see docstring)")
    args = ap.parse_args()

    if args.input.lower().endswith(".arff"):
        raw = read_arff(args.input)
    else:
        raw = pd.read_csv(args.input, na_values=["?", "\t?"], skipinitialspace=True, dtype=str)
    out, rep = convert(raw, args.bp)

    Path(args.output).parent.mkdir(parents=True, exist_ok=True)
    out.to_csv(args.output, index=False)

    print(f"Read {rep['rows_in']} rows -> wrote {rep['rows_out']} rows to {args.output}")
    print(f"Class counts (1 = CKD, 0 = not CKD): {rep['class_counts']}")
    if rep["rows_without_valid_label"]:
        print(f"Dropped {rep['rows_without_valid_label']} rows without a valid label")
    if rep["out_of_range_blanked"]:
        print(f"Blanked values outside the accepted ranges (treated as missing): {rep['out_of_range_blanked']}")
    print(f"Missing values per column (imputed inside the pipeline): {rep['missing_per_column']}")
    if args.bp == "constant":
        print("Blood pressure: set to a constant, so the model does not use it (UCI 'bp' looks diastolic, the app asks for systolic).")
    else:
        print("WARNING: --bp as-is treats the file's blood-pressure column as systolic. Only valid if you have confirmed that.")
    print("\nCaveats: the UCI file is small (about 400 patients, one hospital in India, 2015) and its 'notckd' rows are healthy "
          "controls, so scores are usually near-perfect and overstate real-world screening performance. "
          "Treat results as a demonstration, not clinical validation.")
    print(f"\nNext: python -m app.ml.train --data {args.output}")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, FileNotFoundError) as e:
        sys.exit(f"Error: {e}")
