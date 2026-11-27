"""Facial expression estimate using DeepFace's pretrained emotion model."""
from io import BytesIO

def predict_face_emotion(image_bytes: bytes):
    try:
        from PIL import Image
        from deepface import DeepFace
    except ImportError as exc:
        raise RuntimeError("Install dependencies with: pip install deepface pillow") from exc

    image = Image.open(BytesIO(image_bytes)).convert("RGB")
    import numpy as np
    array = np.asarray(image)
    results = DeepFace.analyze(
        img_path=array,
        actions=["emotion"],
        enforce_detection=False,
        silent=True
    )
    result = results[0] if isinstance(results, list) else results
    scores = result.get("emotion", {})
    if not scores:
        raise RuntimeError("The model did not return expression scores.")
    label = max(scores, key=scores.get)
    return {
        "modality": "face",
        "label": label.lower(),
        "confidence": round(float(scores[label]) / 100.0, 4),
        "scores": {k.lower(): round(float(v) / 100.0, 4) for k, v in scores.items()},
        "notice": "Facial expression estimates are uncertain and must not be treated as a person's true feelings."
    }
