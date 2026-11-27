"""Text embedding backends: transformer (sentence-transformers / HF) with a TF-IDF+SVD fallback."""
import logging
from typing import List

import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer

from config import CHUNK_WORDS, EMBEDDER, MAX_CHUNKS, RANDOM_STATE, TFIDF_COMPONENTS, TRANSFORMER_MODEL

log = logging.getLogger(__name__)


def _chunks(text: str) -> List[str]:
    words = text.split()
    if not words:
        return [""]
    out = [" ".join(words[i:i + CHUNK_WORDS]) for i in range(0, len(words), CHUNK_WORDS)]
    return out[:MAX_CHUNKS]


class TextEmbedder:
    """Turns documents into fixed-size vectors. The backend actually used is stored on the object
    so a model trained with one backend is always served with the same one."""

    def __init__(self, backend: str = EMBEDDER, model_name: str = TRANSFORMER_MODEL):
        self.requested = backend
        self.model_name = model_name
        self.backend = None          # resolved at fit time
        self._model = None           # transformer object, never pickled
        self._tfidf = None
        self._svd = None

    # ---- pickling: drop the heavy transformer, reload lazily ----
    def __getstate__(self):
        state = self.__dict__.copy()
        state["_model"] = None
        return state

    # ---- transformer ----
    def _load_transformer(self):
        if self._model is not None:
            return self._model
        try:
            from sentence_transformers import SentenceTransformer
            self._model = ("st", SentenceTransformer(self.model_name))
        except ImportError:
            import torch
            from transformers import AutoModel, AutoTokenizer
            tok = AutoTokenizer.from_pretrained(self.model_name)
            mdl = AutoModel.from_pretrained(self.model_name).eval()
            self._model = ("hf", (tok, mdl, torch))
        return self._model

    def _encode_transformer(self, texts: List[str]) -> np.ndarray:
        kind, obj = self._load_transformer()
        vectors = []
        for t in texts:
            chunks = _chunks(t)
            if kind == "st":
                emb = obj.encode(chunks, show_progress_bar=False, convert_to_numpy=True)
            else:
                tok, mdl, torch = obj
                with torch.no_grad():
                    enc = tok(chunks, padding=True, truncation=True, max_length=256, return_tensors="pt")
                    out = mdl(**enc).last_hidden_state
                    mask = enc["attention_mask"].unsqueeze(-1)
                    emb = ((out * mask).sum(1) / mask.sum(1)).numpy()
            vectors.append(emb.mean(axis=0))
        return np.vstack(vectors)

    # ---- tfidf ----
    def _fit_tfidf(self, texts: List[str]) -> np.ndarray:
        self._tfidf = TfidfVectorizer(max_features=5000, ngram_range=(1, 2), min_df=2, sublinear_tf=True)
        mat = self._tfidf.fit_transform(texts)
        k = max(2, min(TFIDF_COMPONENTS, mat.shape[1] - 1, mat.shape[0] - 1))
        self._svd = TruncatedSVD(n_components=k, random_state=RANDOM_STATE)
        return self._svd.fit_transform(mat)

    # ---- public API ----
    def fit_transform(self, texts: List[str]) -> np.ndarray:
        texts = list(texts)
        if self.requested in ("auto", "transformer"):
            try:
                emb = self._encode_transformer(texts)
                self.backend = "transformer"
                return emb
            except Exception as exc:  # no package / no network / no weights
                if self.requested == "transformer":
                    raise
                log.warning("Transformer unavailable (%s); falling back to TF-IDF.", exc)
        self.backend = "tfidf"
        return self._fit_tfidf(texts)

    def transform(self, texts: List[str]) -> np.ndarray:
        texts = list(texts)
        if self.backend == "transformer":
            return self._encode_transformer(texts)
        return self._svd.transform(self._tfidf.transform(texts))
