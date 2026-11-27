"""Train the DPR quality and risk models and save them to models/.

Usage:
    python train.py                       # uses data/dprs.csv if present, else synthetic data
    python train.py --data my_dprs.csv    # CSV with columns: text, quality_score, risk_level
    python train.py --synthetic 800       # force synthetic data
    DPR_EMBEDDER=tfidf python train.py    # skip the transformer download
"""
import argparse
import json

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, f1_score, mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split

from config import DATA_DIR, MODEL_DIR, RANDOM_STATE
from src.quality_model import QualityModel
from src.risk_model import RiskModel
from src.synthetic_data import generate_dataset


def load_data(path, n_synth):
    if path:
        return pd.read_csv(path)
    default = DATA_DIR / "dprs.csv"
    if n_synth is None and default.exists():
        return pd.read_csv(default)
    DATA_DIR.mkdir(exist_ok=True)
    df = generate_dataset(n_synth or 600)
    df.to_csv(DATA_DIR / "sample_dprs.csv", index=False)
    return df


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data")
    ap.add_argument("--synthetic", type=int)
    args = ap.parse_args()

    df = load_data(args.data, args.synthetic).dropna(subset=["text", "quality_score", "risk_level"])
    print(f"Loaded {len(df)} DPRs")
    tr, te = train_test_split(df, test_size=0.2, random_state=RANDOM_STATE, stratify=df["risk_level"])

    # --- quality model (also yields out-of-fold scores for the risk model) ---
    quality = QualityModel().fit(tr["text"], tr["quality_score"])
    q_pred = quality.predict(te["text"])
    metrics = {
        "embedder_backend": quality.embedder.backend,
        "n_train": len(tr), "n_test": len(te),
        "quality_mae": float(mean_absolute_error(te["quality_score"], q_pred)),
        "quality_r2": float(r2_score(te["quality_score"], q_pred)),
    }

    # --- risk model trained on out-of-fold quality scores (no leakage) ---
    risk = RiskModel().fit(tr["text"], quality.oof_, tr["risk_level"])
    r_pred = risk.predict(te["text"], q_pred)
    metrics["risk_accuracy"] = float(accuracy_score(te["risk_level"], r_pred))
    metrics["risk_macro_f1"] = float(f1_score(te["risk_level"], r_pred, average="macro"))
    metrics["top_quality_features"] = quality.top_features()

    MODEL_DIR.mkdir(exist_ok=True)
    joblib.dump(quality, MODEL_DIR / "quality_model.joblib")
    joblib.dump(risk, MODEL_DIR / "risk_model.joblib")
    (MODEL_DIR / "metrics.json").write_text(json.dumps(metrics, indent=2))
    print(json.dumps({k: v for k, v in metrics.items() if k != "top_quality_features"}, indent=2))
    print(f"Saved models to {MODEL_DIR}")


if __name__ == "__main__":
    main()
