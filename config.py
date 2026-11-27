"""Central configuration for the DPR quality / risk ML service."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
MODEL_DIR = BASE_DIR / "models"

# Embedding backend: "auto" (try transformer, fall back to TF-IDF), "transformer", "tfidf"
EMBEDDER = os.getenv("DPR_EMBEDDER", "auto")
TRANSFORMER_MODEL = os.getenv("DPR_TRANSFORMER_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
TFIDF_COMPONENTS = 64
CHUNK_WORDS = 200          # words per chunk fed to the transformer
MAX_CHUNKS = 32            # cap per document

RANDOM_STATE = 42

# Sections a complete Detailed Project Report (DPR) is expected to contain.
# name -> header keywords used to detect that section in the document.
DPR_SECTIONS = {
    "executive_summary": ["executive summary", "summary", "project overview"],
    "background": ["background", "introduction", "project rationale", "need for the project"],
    "objectives": ["objectives", "goals", "project aims"],
    "scope_of_work": ["scope of work", "scope", "project components"],
    "technical_design": ["technical design", "technical details", "engineering design", "design and specifications", "technical feasibility"],
    "cost_estimate": ["cost estimate", "project cost", "budget", "cost estimation", "financial outlay"],
    "funding_plan": ["funding plan", "funding", "financing plan", "sources of funds"],
    "implementation_schedule": ["implementation schedule", "timeline", "work plan", "schedule", "project duration"],
    "environmental_impact": ["environmental impact", "environment and social", "environmental and social", "eia"],
    "risk_assessment": ["risk assessment", "risk analysis", "risks and mitigation", "risk management"],
    "monitoring_evaluation": ["monitoring and evaluation", "monitoring", "performance indicators", "evaluation framework"],
    "sustainability": ["sustainability", "operation and maintenance", "o&m", "post-completion"],
}

VAGUE_TERMS = [
    "tbd", "to be decided", "to be determined", "as required", "as applicable",
    "approximately", "roughly", "assumed", "etc", "and so on", "as per need",
    "subject to change", "not yet finalized", "to be finalised", "to be finalized",
]

RISK_TERMS = [
    "delay", "overrun", "litigation", "land acquisition", "shortfall", "dispute",
    "contingency", "mitigation", "uncertain", "dependency", "clearance pending",
    "escalation", "flood", "resettlement",
]

RISK_LEVELS = ["Low", "Medium", "High"]
