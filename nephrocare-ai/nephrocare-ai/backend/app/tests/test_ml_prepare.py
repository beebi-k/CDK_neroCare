"""Tests for the UCI -> model CSV converter. The fixture imitates the UCI file's quirks with INVENTED rows (not real patients)."""
import io

import pandas as pd

from app.ml.prepare_ckd_data import convert
from app.ml.preprocessing import FEATURE_NAMES, TARGET, load_and_clean_csv

UCI_STYLE = """id,age,bp,sg,al,su,rbc,pc,pcc,ba,bgr,bu,sc,sod,pot,hemo,pcv,wc,rc,htn,dm,cad,appet,pe,ane,classification
0,48,80,1.02,1,0,,normal,notpresent,notpresent,121,36,1.2,,,15.4,44,7800,5.2,yes,yes,no,good,no,no,ckd
1,7,50,1.02,4,0,,normal,notpresent,notpresent,?,18,0.8,4.5,3.5,11.3,38,6000,?,no,no,no,good,no,no,ckd
2,62,80,1.01,2,3,normal,normal,notpresent,notpresent,423,53,1.8,,47,9.6,31,7500,,no,\tyes,no,poor,no,yes,ckd\t
3,51,70,1.01,4,0,normal,abnormal,present,notpresent,117,56,3.8,111,2.5,11.2,32,6700,3.9,yes,no,no,poor,yes,yes,ckd
4,41,80,1.025,0,0,normal,normal,notpresent,notpresent,99,25,0.7,140,4.1,15.0,45,6300,4.9,no,no,no,good,no,no,notckd
5,53,90,1.02,0,0,normal,normal,notpresent,notpresent,70,22,0.9,147,3.5,15.1,52,8100,5.2,no, no,no,good,no,no,notckd
6,22,60,1.02,0,0,normal,normal,notpresent,notpresent,97,18,0.8,138,4.3,13.2,40,5800,4.5,no,no,no,good,no,no,notckd
7,35,70,1.02,0,0,normal,normal,notpresent,notpresent,90,20,0.7,142,3.9,14.4,44,6500,4.8,no,no,no,good,no,no,mystery
"""


def _raw():
    return pd.read_csv(io.StringIO(UCI_STYLE), na_values=["?", "\t?"], skipinitialspace=True, dtype=str)


def test_converts_quirks_and_encodes():
    out, rep = convert(_raw())
    assert list(out.columns) == FEATURE_NAMES + [TARGET]
    assert rep["rows_without_valid_label"] == 1            # "mystery" dropped
    assert set(out[TARGET]) == {0, 1} and rep["class_counts"] == {1: 4, 0: 3}
    row2 = out.iloc[2]                                     # "\tyes" diabetes, "poor" appetite, anemia yes, "ckd\t"
    assert row2["diabetes_mellitus"] == 1 and row2["poor_appetite"] == 1 and row2["anemia"] == 1 and row2[TARGET] == 1
    assert out.iloc[4]["poor_appetite"] == 0               # "good"
    assert out.iloc[5]["diabetes_mellitus"] == 0           # " no"


def test_out_of_range_values_become_missing():
    out, rep = convert(_raw())
    assert pd.isna(out.iloc[1]["sodium"])                  # 4.5 is a known UCI entry error
    assert pd.isna(out.iloc[2]["potassium"])               # 47
    assert rep["out_of_range_blanked"] == {"sodium": 1, "potassium": 1}


def test_blood_pressure_defaults_to_constant_and_as_is_keeps_values():
    out, _ = convert(_raw())
    assert out["systolic_bp"].nunique() == 1
    kept, rep = convert(_raw(), bp_mode="as-is")
    assert kept["systolic_bp"].nunique() > 1 and rep["bp_mode"] == "as-is"


def test_output_loads_with_training_loader(tmp_path):
    out, _ = convert(_raw())
    p = tmp_path / "ckd_training.csv"
    out.to_csv(p, index=False)
    loaded = load_and_clean_csv(str(p))
    assert len(loaded) == len(out) and set(loaded[TARGET]) == {0, 1}


ARFF = """% invented rows in the UCI .arff layout (not real patients)
@relation Chronic_Kidney_Disease
@attribute 'age' numeric
@attribute 'bp' numeric
@attribute 'al' numeric
@attribute 'bgr' numeric
@attribute 'bu' numeric
@attribute 'sc' numeric
@attribute 'sod' numeric
@attribute 'pot' numeric
@attribute 'hemo' numeric
@attribute 'htn' {yes,no}
@attribute 'dm' {yes,no}
@attribute 'appet' {good,poor}
@attribute 'pe' {yes,no}
@attribute 'ane' {yes,no}
@attribute 'class' {ckd,notckd}
@data
48,80,1,121,36,1.2,?,?,15.4,yes,yes,good,no,no,ckd
62,80,2,423,53,1.8,135,4.1,9.6,no,\tyes,poor,no,yes,ckd\t
41,80,0,99,25,0.7,140,4.1,15.0,no,no,good,no,no,notckd
"""


def test_reads_arff(tmp_path):
    from app.ml.prepare_ckd_data import read_arff

    p = tmp_path / "ckd.arff"
    p.write_text(ARFF)
    out, rep = convert(read_arff(str(p)))
    assert len(out) == 3 and rep["class_counts"] == {1: 2, 0: 1}
    assert out.iloc[1]["poor_appetite"] == 1 and out.iloc[1]["diabetes_mellitus"] == 1
