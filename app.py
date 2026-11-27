"""MindSync multimodal emotion inference API.

These endpoints estimate observable emotion/sentiment signals for learning UX.
They are NOT mental-health assessments or diagnoses.
Run: uvicorn app:app --reload --host 0.0.0.0 --port 8000
"""
from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel
from typing import Optional

app = FastAPI(title="MindSync ML Service", version="1.0.0")

class TextRequest(BaseModel):
    text: str

@app.get("/health")
def health():
    return {"status": "ok", "service": "mindsync-ml"}

@app.post("/predict/text")
def predict_text(payload: TextRequest):
    try:
        from text_sentiment import predict_sentiment
        return predict_sentiment(payload.text)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

@app.post("/predict/face")
async def predict_face(file: UploadFile = File(...)):
    if file.content_type not in ("image/jpeg", "image/png", "image/webp"):
        raise HTTPException(status_code=415, detail="Upload a JPG, PNG, or WEBP image.")
    data = await file.read()
    try:
        from facial_emotion import predict_face_emotion
        return predict_face_emotion(data)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

@app.post("/predict/voice")
async def predict_voice(file: UploadFile = File(...)):
    if file.content_type not in ("audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp3"):
        raise HTTPException(status_code=415, detail="Upload WAV or MP3 audio.")
    data = await file.read()
    try:
        from voice_emotion import predict_voice_emotion
        return predict_voice_emotion(data)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
