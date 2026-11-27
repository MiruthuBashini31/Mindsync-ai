"""FastAPI service the existing React frontend can call.

Run:  uvicorn api:app --reload --port 8000
"""
import io

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from src.analyzer import DPRAnalyzer

app = FastAPI(title="DPR Quality & Risk API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],  # add your deployed frontend URL
    allow_methods=["*"],
    allow_headers=["*"],
)

_analyzer = None


def get_analyzer() -> DPRAnalyzer:
    global _analyzer
    if _analyzer is None:
        try:
            _analyzer = DPRAnalyzer.load()
        except FileNotFoundError:
            raise HTTPException(503, "Models not found. Run `python train.py` first.")
    return _analyzer


class AnalyzeRequest(BaseModel):
    text: str


def _extract_text(name: str, data: bytes) -> str:
    if name.lower().endswith(".pdf"):
        from pypdf import PdfReader
        return "\n".join((p.extract_text() or "") for p in PdfReader(io.BytesIO(data)).pages)
    return data.decode("utf-8", errors="ignore")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/analyze")
def analyze(req: AnalyzeRequest):
    try:
        return get_analyzer().analyze(req.text)
    except ValueError as e:
        raise HTTPException(422, str(e))


@app.post("/api/analyze-file")
async def analyze_file(file: UploadFile = File(...)):
    text = _extract_text(file.filename or "", await file.read())
    try:
        return get_analyzer().analyze(text)
    except ValueError as e:
        raise HTTPException(422, str(e))
