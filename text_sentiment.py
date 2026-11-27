"""Text sentiment/emotion baseline using a Hugging Face pretrained classifier."""
from functools import lru_cache

@lru_cache(maxsize=1)
def _classifier():
    try:
        from transformers import pipeline
    except ImportError as exc:
        raise RuntimeError("Install transformers and torch: pip install transformers torch") from exc
    # General-purpose sentiment model; labels are sentiment, not clinical emotion.
    return pipeline("sentiment-analysis", model="distilbert-base-uncased-finetuned-sst-2-english")

def predict_sentiment(text: str):
    if not text or not text.strip():
        raise ValueError("Text must not be empty.")
    result = _classifier()(text.strip()[:2000])[0]
    label = result["label"].lower()
    score = float(result["score"])
    return {
        "modality": "text",
        "label": label,
        "confidence": round(score, 4),
        "interpretation": "positive sentiment" if label == "positive" else "negative sentiment",
        "notice": "General sentiment only; not a mental-health assessment."
    }
