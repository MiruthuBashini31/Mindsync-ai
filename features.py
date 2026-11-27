"""Hand-crafted structural / linguistic features for DPR quality and risk models."""
import re
from typing import Dict, Iterable

import numpy as np
import pandas as pd

from config import DPR_SECTIONS, RISK_TERMS, VAGUE_TERMS
from src.preprocessing import clean_text, split_sections

_NUM = re.compile(r"\d[\d,]*\.?\d*")
_SENT = re.compile(r"[.!?]+\s")
_YEAR = re.compile(r"\b(?:19|20)\d{2}\b")
_CURRENCY = re.compile(r"(?:rs\.?|inr|₹|usd|\$)\s*\d", re.I)


def _count_terms(lower: str, terms) -> int:
    return sum(len(re.findall(r"\b" + re.escape(t) + r"\b", lower)) for t in terms)


def build_features(text: str) -> Dict[str, float]:
    text = clean_text(text)
    lower = text.lower()
    words = lower.split()
    n_words = max(len(words), 1)
    n_sent = max(len(_SENT.findall(text + " ")), 1)
    sections = split_sections(text)

    feats: Dict[str, float] = {}
    for name in DPR_SECTIONS:
        body = sections.get(name, "")
        feats[f"has_{name}"] = float(len(body.split()) >= 10)
        feats[f"len_{name}"] = float(np.log1p(len(body.split())))

    present = [feats[f"has_{n}"] for n in DPR_SECTIONS]
    sec_lens = np.array([len(sections.get(n, "").split()) for n in DPR_SECTIONS], dtype=float)
    n_numbers = len(_NUM.findall(text))

    feats.update({
        "section_coverage": float(np.mean(present)),
        "section_balance": float(sec_lens.std() / (sec_lens.mean() + 1e-6)),
        "log_words": float(np.log1p(n_words)),
        "avg_sentence_len": n_words / n_sent,
        "avg_word_len": float(np.mean([len(w) for w in words])) if words else 0.0,
        "number_density": n_numbers / n_words,
        "currency_mentions": float(len(_CURRENCY.findall(text))),
        "year_mentions": float(len(_YEAR.findall(text))),
        "vague_density": _count_terms(lower, VAGUE_TERMS) / n_words * 100,
        "risk_term_density": _count_terms(lower, RISK_TERMS) / n_words * 100,
        "unique_word_ratio": len(set(words)) / n_words,
    })
    return feats


def features_frame(texts: Iterable[str]) -> pd.DataFrame:
    return pd.DataFrame([build_features(t) for t in texts]).fillna(0.0)
