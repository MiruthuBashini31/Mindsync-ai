# DPR Quality & Risk – ML Service

AI models that evaluate the quality and consistency of a Detailed Project Report (DPR) and predict project risk.
Built with Python, Pandas, Scikit-learn and Transformers (NLP). Includes a FastAPI endpoint for the ReactJS frontend and a Streamlit demo.

## What it does

| Component | File | Purpose |
|---|---|---|
| Section parser | `src/preprocessing.py` | Splits a DPR into its 12 standard sections |
| Features | `src/features.py` | Coverage, section balance, readability, number density, vague / risk language |
| Consistency checker | `src/consistency.py` | Budget items vs stated total, conflicting durations, missing sections, vague wording |
| Embeddings | `src/embeddings.py` | Transformer embeddings (`all-MiniLM-L6-v2`, chunked) with automatic TF-IDF+SVD fallback |
| Quality model | `src/quality_model.py` | Gradient Boosting regressor -> quality score 0-100 (grade A-D) |
| Risk model | `src/risk_model.py` | Gradient Boosting classifier -> Low / Medium / High risk with probabilities and top drivers |
| Analyzer | `src/analyzer.py` | Loads saved models and returns one JSON report per DPR |

## Quick start

```bash
cd dpr-ml
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt

python train.py                      # trains on synthetic data, saves models/*.joblib
uvicorn api:app --reload --port 8000 # API for the React app
streamlit run app.py                 # optional demo UI
pytest -q                            # tests
```

No internet or GPU? Use `DPR_EMBEDDER=tfidf python train.py`. If the transformer cannot load, the code falls back to TF-IDF automatically, and the backend used is stored with the model so training and serving always match.

## Using your own data

`train.py` ships with a **synthetic data generator** so everything runs out of the box. Synthetic data only proves the pipeline works; the scores it produces are **not meaningful for real DPRs**. For real use, create a CSV and train on it:

```
text,quality_score,risk_level
"<full DPR text>",78.5,Medium
```

- `quality_score`: 0-100 rating from expert reviewers
- `risk_level`: `Low`, `Medium` or `High`

```bash
python train.py --data data/dprs.csv
```

Aim for a few hundred labelled DPRs at minimum. Check `models/metrics.json` after training.

## API

`POST /api/analyze` with `{"text": "..."}`, or `POST /api/analyze-file` with a PDF/TXT upload (multipart `file`). `GET /health` for liveness.

Example response:

```json
{
  "quality_score": 35.2,
  "quality_grade": "D",
  "risk_level": "High",
  "risk_probabilities": {"High": 0.98, "Low": 0.01, "Medium": 0.01},
  "consistency_score": 37.0,
  "consistency_issues": ["Cost mismatch: components add up to 192.20 crore but total is stated as 255.90 crore (25% gap)."],
  "section_coverage": {"executive_summary": true, "risk_assessment": false},
  "missing_sections": ["background", "scope_of_work"],
  "risk_drivers": [{"feature": "quality_score", "importance": 0.41, "value": 35.2}],
  "recommendations": ["Add project background and the need/rationale supported by data."]
}
```

### Connecting the existing React frontend

```js
// e.g. src/api/dpr.js
const API = process.env.REACT_APP_ML_API || "http://localhost:8000";

export async function analyzeDprFile(file) {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch(`${API}/api/analyze-file`, { method: "POST", body });
  if (!res.ok) throw new Error((await res.json()).detail || "Analysis failed");
  return res.json();
}
```

Add your deployed frontend URL to `allow_origins` in `api.py`.

## Folder structure

```
dpr-ml/
├── api.py              # FastAPI service
├── app.py              # Streamlit demo
├── train.py            # training entry point
├── config.py           # sections, keywords, embedder settings
├── requirements.txt
├── src/                # preprocessing, features, consistency, embeddings, models, analyzer
├── tests/              # pytest smoke tests
├── data/               # sample_dprs.csv (synthetic) or your dprs.csv
└── models/             # saved .joblib models (git-ignored by default)
```

## Notes

- Trained models are git-ignored; run `python train.py` after cloning, or remove the `models/*.joblib` line in `.gitignore` to commit them.
- The consistency checker's regexes assume costs written like `Civil works: Rs 45 crore` and durations like `36 months`. Adjust patterns in `src/consistency.py` to match your DPR format.
