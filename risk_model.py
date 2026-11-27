"""Risk model: predicts Low / Medium / High project risk from DPR features + quality + consistency."""
from typing import Dict, List

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier

from config import RANDOM_STATE, RISK_LEVELS
from src.consistency import check_consistency
from src.features import features_frame


def risk_frame(texts, quality_scores) -> pd.DataFrame:
    feats = features_frame(texts)
    cons = [check_consistency(t) for t in texts]
    feats["quality_score"] = np.asarray(quality_scores, dtype=float)
    feats["consistency_score"] = [c["score"] for c in cons]
    feats["n_issues"] = [len(c["issues"]) for c in cons]
    return feats


class RiskModel:
    def __init__(self):
        self.model = GradientBoostingClassifier(
            n_estimators=200, learning_rate=0.05, max_depth=3, subsample=0.8, random_state=RANDOM_STATE
        )
        self.feature_names_: List[str] = []
        self.classes_: List[str] = []

    def fit(self, texts, quality_scores, labels):
        X = risk_frame(list(texts), quality_scores)
        self.feature_names_ = list(X.columns)
        self.model.fit(X.values, list(labels))
        self.classes_ = list(self.model.classes_)
        return self

    def _x(self, texts, quality_scores) -> pd.DataFrame:
        return risk_frame(list(texts), quality_scores).reindex(columns=self.feature_names_, fill_value=0.0)

    def predict(self, texts, quality_scores) -> List[str]:
        return list(self.model.predict(self._x(texts, quality_scores).values))

    def predict_proba(self, texts, quality_scores) -> List[Dict[str, float]]:
        proba = self.model.predict_proba(self._x(texts, quality_scores).values)
        return [{c: float(p) for c, p in zip(self.classes_, row)} for row in proba]

    def drivers(self, text: str, quality_score: float, k: int = 5):
        """Top global risk drivers together with this document's values."""
        row = self._x([text], [quality_score]).iloc[0]
        imp = self.model.feature_importances_
        order = np.argsort(imp)[::-1][:k]
        return [{"feature": self.feature_names_[i], "importance": float(imp[i]),
                 "value": float(row.iloc[i])} for i in order]
