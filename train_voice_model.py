"""Train a simple voice-emotion baseline from labelled WAV folders."""
import sys
from pathlib import Path
import numpy as np
import librosa
import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report

def extract(path):
    y, sr = librosa.load(path, sr=22050, mono=True, duration=8)
    if len(y) < sr // 2:
        return None
    mfcc = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=20)
    return np.concatenate([mfcc.mean(axis=1), mfcc.std(axis=1)])

def main(folder):
    folder = Path(folder)
    X, y = [], []
    for label_dir in sorted(p for p in folder.iterdir() if p.is_dir()):
        for wav in label_dir.rglob("*.wav"):
            feat = extract(wav)
            if feat is not None:
                X.append(feat)
                y.append(label_dir.name)
    if len(set(y)) < 2 or len(y) < 10:
        raise SystemExit("Need at least 10 WAV files across at least 2 label folders.")
    X, y = np.asarray(X), np.asarray(y)
    model = RandomForestClassifier(n_estimators=250, class_weight="balanced", random_state=42)
    if min(np.unique(y, return_counts=True)[1]) >= 2:
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )
        model.fit(X_train, y_train)
        print(classification_report(y_test, model.predict(X_test)))
    else:
        model.fit(X, y)
        print("Small dataset: trained on all samples; no holdout evaluation.")
    out = Path(__file__).with_name("voice_emotion_model.joblib")
    joblib.dump(model, out)
    print(f"Saved: {out}")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python train_voice_model.py path/to/dataset")
    main(sys.argv[1])
