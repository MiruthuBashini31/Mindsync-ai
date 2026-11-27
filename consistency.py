"""Rule-based cross-section consistency checks (budget totals, durations, completeness)."""
import re
from typing import Dict, List

from config import DPR_SECTIONS, VAGUE_TERMS
from src.preprocessing import clean_text, split_sections

_COST_LINE = re.compile(
    r"(?P<label>[A-Za-z][A-Za-z &/\-]{2,60}?)\s*[:\-–]\s*(?:rs\.?|inr|₹)\s*"
    r"(?P<val>[\d,]+(?:\.\d+)?)\s*(?P<unit>crore|cr|lakh|lakhs|million)?",
    re.I,
)
_DURATION = re.compile(
    r"(?:project duration|duration|completion|completed|implementation period|within)\D{0,25}?"
    r"(?P<n>\d+(?:\.\d+)?)\s*(?P<unit>months?|years?)",
    re.I,
)
_TO_CRORE = {"crore": 1.0, "cr": 1.0, "lakh": 0.01, "lakhs": 0.01, "million": 0.1, None: 1.0}


def _to_crore(val: str, unit) -> float:
    return float(val.replace(",", "")) * _TO_CRORE[(unit or "").lower() or None]


def check_consistency(text: str) -> Dict:
    """Return {'score': 0-100, 'issues': [...]} for a DPR text."""
    text = clean_text(text)
    sections = split_sections(text)
    issues: List[str] = []
    penalty = 0.0

    # 1. Budget: line items must add up to the stated total
    items, totals = [], []
    for m in _COST_LINE.finditer(text):
        amount = _to_crore(m.group("val"), m.group("unit"))
        (totals if "total" in m.group("label").lower() else items).append(amount)
    if totals and items:
        total_stated, items_sum = totals[-1], sum(items)
        gap = abs(total_stated - items_sum) / max(total_stated, 1e-6)
        if gap > 0.02:
            issues.append(
                f"Cost mismatch: components add up to {items_sum:.2f} crore but total is stated as "
                f"{total_stated:.2f} crore ({gap:.0%} gap)."
            )
            penalty += min(30, 10 + gap * 100)
    if len(set(round(t, 2) for t in totals)) > 1:
        issues.append("Multiple conflicting 'total cost' figures found in the document.")
        penalty += 15
    if not totals and "cost_estimate" in sections:
        issues.append("Cost section has no explicit total project cost.")
        penalty += 8

    # 2. Duration: all stated durations should agree
    durations = set()
    for m in _DURATION.finditer(text):
        n = float(m.group("n"))
        durations.add(round(n * 12 if m.group("unit").lower().startswith("year") else n))
    if len(durations) > 1:
        issues.append(f"Inconsistent project duration mentions: {sorted(durations)} months.")
        penalty += 15

    # 3. Section completeness
    missing = [n for n in DPR_SECTIONS if len(sections.get(n, "").split()) < 10]
    if missing:
        issues.append(f"{len(missing)} required section(s) missing or too thin: {', '.join(missing)}.")
        penalty += min(30, 3 * len(missing))
    if "risk_assessment" in missing:
        penalty += 5  # risk section is weighted extra

    # 4. Vague language
    lower = text.lower()
    vague = sum(len(re.findall(r"\b" + re.escape(t) + r"\b", lower)) for t in VAGUE_TERMS)
    if vague >= 3:
        issues.append(f"Vague / non-committal language used {vague} times (e.g. TBD, approximately, assumed).")
        penalty += min(15, vague * 2)

    return {"score": float(max(0.0, 100.0 - penalty)), "issues": issues, "missing_sections": missing}
