"""Smoke tests. Run:  DPR_EMBEDDER=tfidf pytest -q"""
import os

os.environ.setdefault("DPR_EMBEDDER", "tfidf")

import numpy as np

from src.analyzer import DPRAnalyzer
from src.consistency import check_consistency
from src.preprocessing import split_sections
from src.quality_model import QualityModel
from src.risk_model import RiskModel
from src.synthetic_data import generate_dataset

GOOD_COST = "6. Cost Estimate\nCivil works: Rs 10 crore\nEquipment: Rs 5 crore\nTotal project cost: Rs 15 crore\n"
BAD_COST = GOOD_COST.replace("Rs 15 crore", "Rs 30 crore")


def test_section_split():
    s = split_sections("1. Objectives\nReach 5000 households by 2030 with safe water supply.\n2. Risk Assessment\nFlood risk is high.")
    assert "objectives" in s and "risk_assessment" in s


def test_cost_mismatch_detected():
    assert not [i for i in check_consistency(GOOD_COST)["issues"] if "Cost mismatch" in i]
    assert [i for i in check_consistency(BAD_COST)["issues"] if "Cost mismatch" in i]


def test_end_to_end():
    df = generate_dataset(150, seed=1)
    q = QualityModel().fit(df["text"], df["quality_score"], cv=3)
    r = RiskModel().fit(df["text"], q.oof_, df["risk_level"])
    out = DPRAnalyzer(q, r).analyze(df["text"].iloc[0])
    assert 0 <= out["quality_score"] <= 100
    assert out["risk_level"] in {"Low", "Medium", "High"}
    assert np.isclose(sum(out["risk_probabilities"].values()), 1, atol=0.01)
