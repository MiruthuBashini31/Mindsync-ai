"""Synthetic DPR generator so the pipeline can be trained and demoed without real data.

Replace with real, expert-labelled DPRs for production (see README: data format).
"""
import numpy as np
import pandas as pd

from config import DPR_SECTIONS, RANDOM_STATE

TITLES = {
    "executive_summary": "Executive Summary", "background": "Background",
    "objectives": "Objectives", "scope_of_work": "Scope of Work",
    "technical_design": "Technical Design", "cost_estimate": "Cost Estimate",
    "funding_plan": "Funding Plan", "implementation_schedule": "Implementation Schedule",
    "environmental_impact": "Environmental Impact", "risk_assessment": "Risk Assessment",
    "monitoring_evaluation": "Monitoring and Evaluation", "sustainability": "Sustainability",
}

FILLER = {
    "executive_summary": ["The project proposes a new regional water supply scheme serving {n} households.",
                          "It is expected to improve service coverage and reduce water losses significantly."],
    "background": ["The region faces chronic shortages and the existing network is over {y} years old.",
                   "Surveys carried out in {yr} confirm unmet demand across {n} villages."],
    "objectives": ["Provide 24x7 safe drinking water to {n} households by {yr}.",
                   "Reduce non-revenue water from 40 percent to 15 percent through metering."],
    "scope_of_work": ["Construction of an intake well, a treatment plant of {n} KLD capacity and a distribution network.",
                      "Installation of smart meters and a SCADA monitoring system."],
    "technical_design": ["The treatment plant uses rapid gravity filtration designed for peak demand of {n} KLD.",
                         "Pipes are ductile iron and HDPE sized by hydraulic modelling with a {y} year design horizon."],
    "funding_plan": ["Funding is shared between the central scheme, the state government and a municipal contribution.",
                     "Disbursement is linked to physical milestones certified by an independent engineer."],
    "environmental_impact": ["An environmental screening found no protected habitat within {y} km of the site.",
                             "Construction impacts are mitigated through dust control and a waste management plan."],
    "risk_assessment": ["Key risks include land acquisition delay, cost escalation and flood exposure of the intake.",
                        "Mitigation: early land acquisition, a 5 percent contingency and elevated intake structures."],
    "monitoring_evaluation": ["Progress is tracked monthly using performance indicators for coverage and losses.",
                              "A third-party evaluation is conducted at mid-term and completion."],
    "sustainability": ["Operation and maintenance is funded by tariff revenue and a dedicated O&M reserve.",
                       "Local staff are trained and a five year performance contract covers the plant."],
}
VAGUE_PHRASES = ["The exact quantity is TBD.", "Costs are approximately assumed and subject to change.",
                 "Further details to be decided as required.", "Dates are roughly planned, etc."]
COST_ITEMS = ["Civil works", "Equipment", "Pipeline network", "Land and compensation", "Contingency"]


def _fill(sentence, rng):
    return sentence.format(n=int(rng.integers(500, 90000)), y=int(rng.integers(5, 40)),
                           yr=int(rng.integers(2025, 2032)))


def make_dpr(rng: np.random.Generator):
    q = float(rng.beta(2.2, 1.6))                       # latent quality 0-1
    present = {s: rng.random() < (0.35 + 0.65 * q) for s in DPR_SECTIONS}
    present["cost_estimate"] = present["cost_estimate"] or rng.random() < 0.7
    detail = 1 + int(q * 4)
    cost_ok = rng.random() < (0.25 + 0.75 * q)
    dur_ok = rng.random() < (0.3 + 0.7 * q)
    vague_n = int(rng.poisson(max(0.1, (1 - q) * 5)))
    duration = int(rng.choice([18, 24, 30, 36, 48, 60]))

    parts = ["Detailed Project Report: Regional Water Supply Scheme\n"]
    idx = 1
    for s in DPR_SECTIONS:
        if not present[s]:
            continue
        body = []
        for _ in range(detail):
            body += [_fill(x, rng) for x in FILLER.get(s, FILLER["background"])]
        if s == "cost_estimate":
            vals = [round(float(rng.uniform(5, 60)), 1) for _ in COST_ITEMS]
            body += [f"{n}: Rs {v} crore" for n, v in zip(COST_ITEMS, vals)]
            total = round(sum(vals), 1)
            if not cost_ok:
                total = round(total * float(rng.uniform(1.06, 1.35)), 1)
            body.append(f"Total project cost: Rs {total} crore")
        if s == "implementation_schedule":
            body.append(f"Project duration: {duration} months.")
            body.append(f"Overall completion within {duration if dur_ok else duration + 12} months of award.")
        if s == "risk_assessment" and q > 0.6:
            body.append("A risk register assigns owners, probabilities and impact ratings to each risk.")
        parts.append(f"{idx}. {TITLES[s]}\n" + " ".join(body) + "\n")
        idx += 1
    text = "\n".join(parts)
    text += "\n".join(VAGUE_PHRASES[int(rng.integers(len(VAGUE_PHRASES)))] for _ in range(vague_n))

    coverage = np.mean(list(present.values()))
    quality = 100 * (0.5 * coverage + 0.2 * cost_ok + 0.1 * dur_ok + 0.1 * min(detail / 5, 1)
                     + 0.1 * max(0, 1 - vague_n / 5)) + rng.normal(0, 2.5)
    quality = float(np.clip(quality, 0, 100))
    risk_pts = (0 if present["risk_assessment"] else 2) + (0 if cost_ok else 2) + (0 if dur_ok else 1) \
        + (2 if quality < 50 else 1 if quality < 70 else 0) + (1 if duration >= 48 else 0) \
        + (0 if present["environmental_impact"] else 1) + float(rng.normal(0, 0.4))
    risk = "High" if risk_pts >= 4.5 else "Medium" if risk_pts >= 2.2 else "Low"
    return text, round(quality, 1), risk


def generate_dataset(n: int = 600, seed: int = RANDOM_STATE) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    rows = [make_dpr(rng) for _ in range(n)]
    return pd.DataFrame(rows, columns=["text", "quality_score", "risk_level"])
