"""Voice emotion inference using a locally trained scikit-learn model.

Train the model first with train_voice_model.py. Expected dataset layout:
dataset/
  angry/*.wav
  happy/*.wav
  sad/*.wav
  neutral/*.wav

The script extracts MFCC summary features and saves voice_emotion_model.joblib.
"""
from io import BytesIO
from pathlib import Path
import tempfile

MODEL_PATH = Path(__file__).with_name("voice_emotion_model.joblib")

def _features(path):
    import librosa
    import numpy as np
    y, sr = librosa.load(path, sr=22050, mono=True, duration=8)
    if len(y) < sr // 2:
        raise ValueError("Audio is too short; provide at least 0.5 seconds.")
    mfcc = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=20)
    return np.concatenate([mfcc.mean(axis=1), mfcc.std(axis=1)]).reshape(1, -1)

def predict_voice_emotion(audio_bytes: bytes):
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            "Voice model is not trained yet. Add labelled WAV files under dataset/<label>/ "
            "and run: python train_voice_model.py dataset"
        )
    import joblib
    with tempfile.NamedTemporaryFile(suffix=".wav") as temp:
        temp.write(audio_bytes)
        temp.flush()
        model = joblib.load(MODEL_PATH)
        features = _features(temp.name)
    probs = model.predict_proba(features)[0]
    classes = model.classes_
    idx = int(probs.argmax())
    return {
        "modality": "voice",
        "label": str(classes[idx]),
        "confidence": round(float(probs[idx]), 4),
        "scores": {str(c): round(float(p), 4) for c, p in zip(classes, probs)},
        "notice": "Voice emotion is approximate and affected by language, microphone, accent, and noise."
    }
