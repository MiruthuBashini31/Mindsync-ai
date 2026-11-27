"""Inference wrapper: load trained models and analyse a DPR."""
import joblib

from config import MODEL_DIR
from src.consistency import check_consistency
from src.preprocessing import clean_text, split_sections
from config import DPR_SECTIONS

RECOMMENDATIONS = {
    "executive_summary": "Add an executive summary covering scope, cost, duration and expected benefits.",
    "background": "Add project background and the need/rationale supported by data.",
    "objectives": "State measurable objectives with targets and dates.",
    "scope_of_work": "Define the scope of work and project components explicitly.",
    "technical_design": "Provide technical design details, standards and capacity calculations.",
    "cost_estimate": "Include an itemised cost estimate with a reconciled total.",
    "funding_plan": "Add a funding plan showing sources of funds and disbursement schedule.",
    "implementation_schedule": "Add an implementation schedule with milestones and durations.",
    "environmental_impact": "Add an environmental and social impact assessment.",
    "risk_assessment": "Add a risk assessment with mitigation measures and contingency.",
    "monitoring_evaluation": "Define monitoring and evaluation indicators and responsibilities.",
    "sustainability": "Describe operation, maintenance and long-term sustainability arrangements.",
}


def grade(score: float) -> str:
    return "A" if score >= 85 else "B" if score >= 70 else "C" if score >= 55 else "D"


class DPRAnalyzer:
    def __init__(self, quality_model, risk_model):
        self.quality = quality_model
        self.risk = risk_model

    @classmethod
    def load(cls, model_dir=MODEL_DIR):
        return cls(joblib.load(model_dir / "quality_model.joblib"),
                   joblib.load(model_dir / "risk_model.joblib"))

    def analyze(self, text: str) -> dict:
        text = clean_text(text)
        if len(text.split()) < 30:
            raise ValueError("DPR text is too short to analyse (need at least 30 words).")
        q = float(self.quality.predict([text])[0])
        label = str(self.risk.predict([text], [q])[0])
        proba = {str(k): v for k, v in self.risk.predict_proba([text], [q])[0].items()}
        cons = check_consistency(text)
        sections = split_sections(text)
        coverage = {n: len(sections.get(n, "").split()) >= 10 for n in DPR_SECTIONS}
        recs = [RECOMMENDATIONS[n] for n in cons["missing_sections"]]
        recs += [i for i in cons["issues"] if "required section(s)" not in i]
        return {
            "quality_score": round(q, 1),
            "quality_grade": grade(q),
            "risk_level": label,
            "risk_probabilities": {k: round(v, 3) for k, v in proba.items()},
            "consistency_score": round(cons["score"], 1),
            "consistency_issues": cons["issues"],
            "section_coverage": coverage,
            "missing_sections": cons["missing_sections"],
            "risk_drivers": self.risk.drivers(text, q),
            "recommendations": recs,
        }
