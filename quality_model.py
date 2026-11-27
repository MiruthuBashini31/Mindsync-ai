"""Quality model: DPR text -> quality score (0-100) using structural features + text embeddings."""
from typing import List

import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.model_selection import cross_val_predict

from config import RANDOM_STATE
from src.embeddings import TextEmbedder
from src.features import features_frame


class QualityModel:
    def __init__(self, embedder: TextEmbedder = None):
        self.embedder = embedder or TextEmbedder()
        self.model = GradientBoostingRegressor(
            n_estimators=300, learning_rate=0.05, max_depth=3, subsample=0.8, random_state=RANDOM_STATE
        )
        self.feature_names_: List[str] = []
        self.oof_: np.ndarray = None   # out-of-fold predictions, used to train the risk model without leakage

    def _matrix(self, texts, fit: bool = False) -> np.ndarray:
        feats = features_frame(texts)
        if fit:
            self.feature_names_ = list(feats.columns)
        feats = feats.reindex(columns=self.feature_names_, fill_value=0.0)
        emb = self.embedder.fit_transform(texts) if fit else self.embedder.transform(texts)
        return np.hstack([feats.values, emb])

    def fit(self, texts, y, cv: int = 5):
        texts, y = list(texts), np.asarray(y, dtype=float)
        X = self._matrix(texts, fit=True)
        if cv and cv > 1:
            self.oof_ = np.clip(cross_val_predict(self.model, X, y, cv=cv), 0, 100)
        self.model.fit(X, y)
        return self

    def predict(self, texts) -> np.ndarray:
        return np.clip(self.model.predict(self._matrix(list(texts))), 0, 100)

    def top_features(self, k: int = 8):
        """Most influential hand-crafted features (embedding dims are excluded for readability)."""
        n = len(self.feature_names_)
        imp = self.model.feature_importances_[:n]
        order = np.argsort(imp)[::-1][:k]
        return [(self.feature_names_[i], float(imp[i])) for i in order]
