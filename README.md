# Mental Health Score Predictor

An end-to-end machine learning web application that predicts a student's mental
health score (0–10) from lifestyle, academic and social-media usage patterns.
Built to demonstrate a complete ML workflow — data analysis, feature engineering,
pipeline design, model comparison, and production deployment — not just a model
in a notebook.

**Live demo**
- Frontend: `https://mental-health-predictor-1-wbau.onrender.com`
- Backend API (Swagger docs): `https://mental-health-predictor-ovtt.onrender.com/docs`

> Educational project — predictions are informational only and not a medical diagnosis.

---

## What this project demonstrates

| Skill area              | Where it shows up                                                  |
|--------------------------|---------------------------------------------------------------------|
| Data analysis            | EDA, outlier detection (IQR method), distribution/skew checks       |
| Feature engineering      | High-cardinality category grouping, skew correction, ordinal encoding |
| Pipeline design           | Single `sklearn.Pipeline` combining preprocessing + model, no train/serve skew |
| Model selection           | Compared 3 candidate models with consistent metrics before choosing one |
| Hyperparameter tuning     | `RandomizedSearchCV` with cross-validation, and a data-driven decision to *not* use the tuned result |
| API design                | FastAPI with Pydantic request/response validation                   |
| Full-stack integration    | Vanilla JS frontend calling a Python ML backend over REST            |
| Deployment                | Two independently deployed Render services (static frontend + API)  |

---

## Data & feature engineering

The dataset includes 12 raw features covering demographics, academic load, and
social-media behaviour, used to predict `Mental_Health_Score`.

**Key engineering decisions:**

- **High-cardinality categorical handling** — `Country` had 111 unique values.
  One-hot encoding all of them would have exploded dimensionality and diluted
  signal, so countries were grouped into the **top 10 most frequent + "Other"**
  before encoding.
- **Skew correction** — `Study_Hours` was right-skewed, so a `log1p` transform
  was applied before scaling, rather than scaling the raw skewed distribution.
- **Ordinal vs nominal encoding** — `Stress_Level` has a natural order
  (`Low < Medium < High < Very High`), so it was encoded with `OrdinalEncoder`
  using an explicit category order instead of one-hot encoding, preserving that
  ordinal relationship for the model.
- **Leakage prevention** — the train/test split was performed *before* any
  preprocessing, and all transformations (scaling, encoding) were fit only on
  the training fold via the pipeline, then applied to test data — not the other
  way around.

## Preprocessing pipeline

All preprocessing is expressed as a single `ColumnTransformer` inside a
`Pipeline`, so the exact same transformation logic used in training runs
automatically at inference time — no manual re-implementation, no train/serve
mismatch:

```
ColumnTransformer
├── skewed_pipeline   → log1p + StandardScaler        (Study_Hours)
├── plain_pipeline    → StandardScaler                (Age, Usage Hours, Unlocks,
│                                                       Activity Hours, Sleep Hours)
├── ordinal_pipeline  → OrdinalEncoder (explicit order) (Stress_Level)
└── OneHot_pipeline   → OneHotEncoder(handle_unknown='ignore')
                                                        (Gender, Academic_Level,
                                                         Platform, Purpose,
                                                         grouped_countries)
```

`handle_unknown='ignore'` on the nominal encoder means the API can safely accept
a category it has never seen (e.g. an unusual platform name) without crashing —
important for a public-facing endpoint.

## Model comparison & selection

Three candidates were trained on identical preprocessed data and compared on
held-out test data using R², MAE and RMSE:

| Model                     | Test R² | Train R² | MAE   | RMSE  |
|----------------------------|:------:|:--------:|:-----:|:-----:|
| Linear Regression (baseline) | 0.753 | 0.718   | 0.513 | 0.653 |
| **Random Forest (default)**  | **0.882** | 0.981 | **0.339** | **0.451** |
| Random Forest (tuned)      | 0.870  | 0.957    | 0.360 | 0.475 |

**Why Random Forest over Linear Regression:** the relationship between usage
patterns and mental health score isn't purely linear/additive — Random Forest's
ability to capture non-linear interactions between features (e.g. sleep × stress,
usage hours × study hours) gave a meaningfully higher R² and lower error.

**Why the default Random Forest over the tuned one:** hyperparameter tuning via
`RandomizedSearchCV` (15 iterations, 5-fold CV, tuning `n_estimators`,
`max_depth`, `min_samples_split`, `min_samples_leaf`) found a configuration that
generalised *slightly worse* on the held-out test set than the untuned default
(0.870 vs 0.882 R²), despite fitting the training data more tightly. Rather than
default to "tuned must be better," the decision was based on the actual test-set
comparison — the untuned Random Forest was selected as the final model because it
generalised best on unseen data, which is the metric that matters in production.

This is intentional: **tuning is a search, not a guarantee** — it should always be
validated against a baseline before being shipped.

---

## Architecture

```
┌────────────────────┐        HTTPS / JSON        ┌──────────────────────┐
│  Frontend (Render   │ ───────────────────────▶  │  FastAPI backend      │
│  Static Site)        │                            │  (Render Web Service) │
│  HTML/CSS/vanilla JS │ ◀─────────────────────── │  Pydantic validation   │
└────────────────────┘        prediction JSON       │  sklearn Pipeline      │
                                                     │  (preprocessing+model) │
                                                     └──────────────────────┘
```

---

## Project structure

```
mental-health-predictor/
│
├── main.py                # FastAPI app: validation, /predict endpoint
├── requirements.txt        # Backend dependencies
├── *.pkl                   # Trained pipeline artifact (preprocessing + model)
│
├── index.html              # Frontend markup
├── style.css                # Frontend styling
├── script.js                 # Frontend logic + API calls
│
└── README.md
```

The training notebook (EDA, feature engineering, pipeline construction, model
comparison, hyperparameter search) is kept separate from the production code —
`main.py` only loads the final trained artifact and serves predictions.

---

## Running locally

### 1. Backend (FastAPI)

```bash
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 2200 --reload
```

API available at `http://127.0.0.1:2200`, interactive docs at
`http://127.0.0.1:2200/docs`.

### 2. Frontend

```bash
cd frontend-folder
python -m http.server 5500
```

Open `http://127.0.0.1:5500`. Update `API_URL` in `script.js` if your backend
runs somewhere other than the default.

---

## API contract

**Endpoint:** `POST /predict`

**Request:**

```json
{
  "age": 21,
  "gender": "Male",
  "country": "India",
  "academic_level": "Undergraduate",
  "most_used_platform": "Instagram",
  "purpose_of_use": "Education",
  "avg_daily_usage_hours": 4.5,
  "daily_unlocks": 25,
  "study_hours": 5,
  "physical_activity_hours": 1,
  "sleep_hours_per_night": 7,
  "stress_level": "Medium"
}
```

**Response:**

```json
{
  "prediction_mental_health_score": 6.36
}
```

All ranges and allowed categorical values are enforced server-side via Pydantic
(`Field` constraints and `Literal` types) — the frontend mirrors these checks for
responsiveness, but the backend is the single source of truth.

---

## Deployment strategy

Deployed as two independent Render services, decoupling frontend release cycles
from backend/model release cycles:

- **Web Service (backend)** — `uvicorn main:app --host 0.0.0.0 --port $PORT`,
  with CORS enabled to accept cross-origin requests from the static frontend.
- **Static Site (frontend)** — serves `index.html`/`style.css`/`script.js`
  directly, calling the backend's public Render URL.

Both auto-deploy on push to the connected branch, with manual deploy available
for on-demand redeploys.

---

## Disclaimer

This project is for educational and informational purposes only. The predicted
score comes from a machine learning model trained on a public dataset and does
not constitute a medical diagnosis or professional mental health advice. If you
or someone you know is struggling, please reach out to a qualified professional
or a local crisis support service.
