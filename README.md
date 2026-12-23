# NephroCare AI

AI-Powered Chronic Kidney Disease Prediction, Monitoring and Healthcare Assistance System.
React + Vite + Tailwind frontend · FastAPI + SQLAlchemy 2 + Alembic backend · PostgreSQL · scikit-learn / XGBoost / SHAP.

```
nephrocare-ai/
├── backend/      FastAPI app (api → schemas → permissions → services → repositories → database)
├── frontend/     React app (pages → components → services/Axios → context → routes)
├── tests_e2e/    Playwright browser test (real UI + real API + real database)
├── render.yaml   Render blueprint (backend + PostgreSQL)  – not exercised here, see "Deployment"
└── README.md
```

## What was verified

| Check | Result |
|---|---|
| Backend pytest suite (auth, refresh rotation, isolation, consent, uploads, ML, appointments…) | **36 passed** (in-memory SQLite) |
| Alembic migration on **PostgreSQL 16** | creates all 14 tables |
| Browser end-to-end test (26 steps: register → login → record → ML screening → report → doctor verification → booking → consent → consultation → admin) against **PostgreSQL** | **all steps pass**, no server errors |
| Frontend `eslint` / `vite build` | 0 errors |

Not verified (needs your keys / accounts): live Gemini/OpenAI replies, Google Places nearby search, real SMTP e-mail, Render/Vercel deployment. The code paths exist and fail gracefully without keys.

---

## 1. Prerequisites (Windows)

* Python 3.11 – 3.13 (3.12 recommended) · Node.js 20+ · PostgreSQL 15+ (https://www.postgresql.org/download/windows/)

## 2. Database (PowerShell)

```powershell
# password = the one you chose when installing PostgreSQL
psql -U postgres -c "CREATE DATABASE nephrocare;"
```

## 3. Backend (PowerShell)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1            # if blocked:  Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
pip install -r requirements.txt
```

Edit `backend/.env`:

```
DATABASE_URL=postgresql+psycopg2://postgres:YOUR_PASSWORD@localhost:5432/nephrocare
SECRET_KEY=<paste output of:  python -c "import secrets; print(secrets.token_urlsafe(64))">
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=choose-a-strong-password-10+chars
```

Create the tables, the first administrator and the ML model, then start the API:

```powershell
alembic upgrade head                     # expected: Running upgrade  -> 0001, initial schema
python -m app.database.init_db --create-admin    # expected: Admin ready: you@example.com
python -m app.ml.train                   # ~1-2 min; prints the 10-model comparison + held-out metrics
python run.py                            # expected: Uvicorn running on http://127.0.0.1:8000
```

Open http://localhost:8000/docs (Swagger). To call protected endpoints: `POST /api/v1/auth/login`,
copy `access_token`, click **Authorize**, paste it. (`/auth/refresh` and `/auth/logout` additionally need the header
`X-Requested-With: XMLHttpRequest` and the cookie – easiest to test in Postman.)

## 4. Frontend (PowerShell)

```powershell
cd frontend
npm install
npm run dev                              # expected: Local: http://localhost:5173/
```

Log in as the admin you created, or register a patient / doctor from the UI.
Doctors can log in only after an administrator approves them under **Admin → Doctor Verification**.
The hospital directory starts **empty**: add real hospitals under **Admin → Hospitals** (nothing is invented).

### UI theme, dark mode and animations

* **Palette**: `#8E1523` crimson · `#CE4F2F` burnt orange · `#E29B6A` sand · `#F3B6B6` blush. All colours are CSS variables defined once in
  `frontend/tailwind.config.js`; the existing `brand-*`, `slate-*` and status colours re-map automatically, so no page needs per-component dark styles.
* **Dark mode**: toggle (Light / Dark / System) in the top bar; the choice is remembered in `localStorage` and applied before first paint (no flash).
  Code: `context/ThemeContext.jsx`, `components/common/ThemeToggle.jsx`.
* **Components**: `components/ui/*` follow the shadcn/ui pattern (Radix UI primitives, `class-variance-authority`, `tailwind-merge`), keeping the folder
  layout from your spec. Modal = Radix Dialog; theme menu = Radix DropdownMenu.
* **Animations**: Framer Motion (page transitions, scroll reveals, animated sidebar pill, stat cards) + `tailwindcss-animate` (toasts, dialogs).
  Honours the OS "reduce motion" setting. **Backgrounds**: drifting colour glows and a dotted grid (`AnimatedBackground.jsx`).
* After pulling this update run `npm install` in `frontend/` (new dependencies: framer-motion, @radix-ui/*, class-variance-authority, clsx, tailwind-merge, tailwindcss-animate).
* The Inter font loads from Google Fonts; offline it falls back to the system font.

## 5. Tests

```powershell
cd backend
python -m pytest app/tests -q            # expected: 36 passed (uses in-memory SQLite; ML tests need `python -m app.ml.train` first)
```

Browser test (needs a **fresh** database, backend started with `RATE_LIMIT_ENABLED=false` and the admin
`admin@e2e.dev` / `AdminPass12345`, plus the frontend running):

```powershell
pip install playwright; python -m playwright install chromium
python tests_e2e/e2e_smoke.py
```

---

## Architecture notes

* **Auth**: Argon2id hashes; 15-minute JWT access token (kept in memory only, never localStorage); opaque refresh token in an
  `HttpOnly` + `SameSite` cookie, stored hashed server-side, **rotated on every refresh**, with reuse detection (a replayed old
  token revokes all sessions of that user). Cookie endpoints require an `X-Requested-With` header (CSRF defence).
  Reset/verify tokens are single-use and stored hashed. Login does not reveal whether an e-mail exists.
* **Authorization**: roles enforced in FastAPI dependencies *and* in React routes. The patient identity is always derived from the
  token – no endpoint accepts a client-supplied patient id for patient data. Doctors can read a patient's records only through an
  accepted/completed appointment where the patient ticked **share records**; unticking revokes access immediately. Every doctor view is audit-logged.
* **Admin** accounts exist only via `python -m app.database.init_db --create-admin`; public registration rejects `role=admin`.
* **Health records**: validated ranges and fixed units; eGFR is auto-calculated with CKD-EPI 2021 when creatinine, date of birth and sex are available.
* **Uploads**: PDF/PNG/JPEG only, extension + content-type + magic-byte check, size limit, random stored filename, owner-only download.
* **Appointments**: conflict detection for both doctor and patient; explicit status-transition rules per role.
* **Hospitals**: service badges/filters (dialysis, nephrology, emergency) only count when an admin marked the hospital's services **verified**.
  Live Google results are labelled "services not verified".
* **Emergency**: fixed rule set (`services/emergency_service.py`), independent of the ML model; never tells the user they are safe; 112 always shown.
* Extra tables beyond the 10 required: `consultations`, `medical_reports`, `auth_tokens`. Extra frontend page: `pages/auth/VerifyEmail.jsx` (e-mail link target).
* Admin API calls live in `userService.js`, `doctorService.js` and `hospitalService.js` (no separate admin service in your folder spec).

## Machine-learning model – read this before presenting results

* `python -m app.ml.train` benchmarks all 10 algorithms with stratified 5-fold cross-validation (imputer + scaler inside the
  pipeline, so no leakage), picks the winner **by cross-validation only**, tunes it, evaluates once on a held-out 20 % test set
  (accuracy, precision, recall, F1, specificity, ROC-AUC, PR-AUC, confusion matrix) and computes SHAP explanations.
* **By default it trains on SYNTHETIC data** generated in `app/ml/preprocessing.py`, because no dataset ships with the project.
  The metrics it prints and the app displays are therefore **not clinical performance**, and the UI says so. For a real result,
  obtain a real dataset (e.g. UCI *Chronic Kidney Disease*), prepare a CSV with the model's columns + `class`, and run
  `python -m app.ml.train --data your.csv`. Columns: `age, systolic_bp, albumin, blood_glucose, blood_urea, serum_creatinine,
  sodium, potassium, hemoglobin, hypertension, diabetes_mellitus, anemia, pedal_edema, poor_appetite, class`.
  Careful mapping from UCI: `htn, dm, ane, pe` are yes/no; `appet` is good/poor so convert **poor → yes**; and UCI's `bp` column is
  not clearly *systolic*, so decide deliberately how to use it rather than renaming it blindly.
* The model returns a screening estimate with the contributing factors – never a diagnosis.
* The emergency rules are conservative but **have not been reviewed by a clinician**; have a nephrologist review them before any real-world use.

### Train on the real UCI dataset

1. Download *Chronic Kidney Disease* from the UCI repository (https://archive.ics.uci.edu/dataset/336, "Download" gives a zip containing `.arff` files). Kaggle copies of `kidney_disease.csv` also work. Keep the dataset's licence/citation (L. Jerlin Rubini, P. Soundarapandian, P. Eswaran, UCI, 2015).
2. Put the `.arff` (or CSV) file in `backend/data/`, then, in `backend`, with the venv active:

```powershell
python -m app.ml.prepare_ckd_data --input data\chronic_kidney_disease.arff --output data\ckd_training.csv
python -m app.ml.train --data data\ckd_training.csv
```

3. Restart the backend (`python run.py`). The CKD screening page drops its "development model" warning because the model's data source is now your file.

Notes on the conversion (printed by the script): out-of-range entry errors (e.g. sodium 4.5, potassium 47) are blanked; UCI's `bp` column looks **diastolic** (median 80) while the app asks for **systolic**, so by default blood pressure is ignored by the model rather than mislabelled (`--bp as-is` overrides this only if you have confirmed the column is systolic).
Be honest about the result: the dataset is about 400 patients from one hospital, and its "notckd" rows are healthy controls, so scores are usually near-perfect and say little about real screening performance.

## Optional integrations (`backend/.env`)

| Feature | Setting |
|---|---|
| AI assistant | `GEMINI_API_KEY` (or `OPENAI_API_KEY`), `AI_PROVIDER=auto|gemini|openai`. Without a key the chat shows a friendly error. |
| Nearby hospitals via Google | `GOOGLE_MAPS_API_KEY` (Places API (New), server-side). Map embed uses OpenStreetMap unless `VITE_GOOGLE_MAPS_EMBED_KEY` is set (referrer-restrict it). |
| E-mail (verify / reset) | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`. Without SMTP the e-mail (including the reset link) is **printed in the backend console**. |

Rate limiting (login, register, forgot-password, prediction, AI) is in-memory per process; use Redis if you run several instances.

## Common errors

| Symptom | Fix |
|---|---|
| `psycopg2.OperationalError: password authentication failed` | Wrong password in `DATABASE_URL`. |
| `database "nephrocare" does not exist` | Run the `CREATE DATABASE` command in step 2. |
| 503 "CKD screening model has not been trained yet" | Run `python -m app.ml.train`. |
| Browser shows "Cannot reach the server" | Start the backend; `CORS_ORIGINS` must equal the frontend origin (`http://localhost:5173`). |
| Logged out on every refresh | Use `localhost` for both apps (not a mix of `127.0.0.1` and `localhost`). |
| `Activate.ps1 cannot be loaded` | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| `shap`/`xgboost` install fails | Use Python 3.12 and upgrade pip: `python -m pip install -U pip`. |

## Deployment (configuration provided, not exercised here)

* **Database + backend (Render)**: `render.yaml` provisions PostgreSQL and the API (build trains the model, start runs migrations and creates the admin from env vars). Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `FRONTEND_URL`, `CORS_ORIGINS`, `COOKIE_SECURE=true`.
* **Frontend (Vercel)**: set `VITE_API_BASE_URL=/api/v1` and put your Render hostname into `frontend/vercel.json`; its rewrite proxies `/api/*` to Render so the refresh cookie stays first-party. Render's free tier sleeps – the first request can be slow.
* Never commit `.env` files or API keys; the provided `.env` files contain development placeholders only.


## Interface design notes (second polish pass)

- Neutral graphite palette with crimson `#8E1523` as the single accent (sand `#E29B6A` in dark mode). `#CE4F2F` and `#F3B6B6` are used sparingly in charts.
- Fonts are bundled through npm (Instrument Sans, Instrument Serif, IBM Plex Mono), so the app renders the same offline.
- Signature element: `RangeTick`, a small track showing the typical range and the measured value, on every measurement.
- Motion is kept only where it explains something: page fade, staggered dashboard entry, count-up on totals, the range marker sliding to its value, the chart line drawing once, dialogs and menus. All of it respects "reduce motion".
- Landing and login previews are labelled "example result, sample data".
