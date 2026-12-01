# Project: TrackSense (F1-Telemetry-Project)

FastAPI backend, Next.js 16 frontend, PostgreSQL via SQLAlchemy. Models are XGBoost / scikit-learn trained in Jupyter notebooks. Work is tracked on the GitHub project board, one ticket per branch and PR.

## Commands

- Backend: `uvicorn main:app --reload --port 8000` from `backend/src` with `backend/.venv` active (API docs at `/docs`)
- Frontend: `npm run dev` from `frontend` (port 3000)
- Frontend checks: `npx eslint src`, `npx tsc --noEmit`, `npx next build` from `frontend`. CI runs these three on every PR, so run them before saying a frontend change is done
- Tests: `backend/.venv/Scripts/python -m unittest discover -s tests` from the repo root
- Database: `python -m database.load_data` from `backend/src` (creates the tables and reloads them from `data/kaggle/`)
- Notebooks: run from their own folder with the `backend/.venv` kernel

## Style (every type of development)

- Keep code simple, human readable and non-pythonic: plain named steps and loops, no lambdas, clever one-liners, getattr/isinstance tricks or argparse. In TypeScript the same: plain functions and early returns, no nested ternaries or long chained one-liners
- Make the smallest change that solves the ticket. Reuse an existing helper, service or component before writing a new one
- Comment only the why the code can't show, in one line
- Markdown (notebook cells, docs, PR descriptions): no headers (this file is the exception), and explain each decision in a sentence or two
- Commits and PRs: PRs go into `main` and reference their issue (`Closes #13`)

## Bug fixes

- Reproduce the bug first, then find every caller of the code you change and fix the root cause once, in the shared code
- Add a small test in `tests/` (unittest) when the logic can be tested without the full dataset
- Fix only the ticket's bug; list other problems you find in the PR instead of fixing them

## Backend

- Routes go in `backend/src/app/api/`, logic in `app/services/`, request and response schemas in `app/models/schemas.py`, small shared helpers in `app/lib/`
- `main.py` is app startup plus the prediction endpoints; imports assume you run from `backend/src`
- Use `backend/src/paths.py` for data and cache folders instead of building paths by hand
- Python dependencies go in `backend/requirements.txt`; settings and secrets come from `backend/.env` (template: `.env-example`)

## Frontend

- Pages live in `frontend/src/app/<page>/`, their components in `frontend/src/components/<page>/`, shared components in `components/shared/`
- Every backend call goes through `frontend/src/lib/api.ts`; static data lives in `frontend/src/data/`
- Styling is Tailwind CSS 4; match the existing pages before adding new patterns
- The API base URL comes from `NEXT_PUBLIC_API_BASE_URL` in `frontend/.env.local`

## Database

- Tables are defined in `backend/src/database/schema/models.py`; the engine and `get_db()` are in `database/connection.py`
- `database/load_data.py` loads the CSVs in `data/kaggle/`; update `docs/data.md` when tables change
- The database is moving to Supabase (#55, #58); check `docs/issues.md` before changing the schema

## Models

- Training and evaluation code goes in Jupyter notebooks in `backend/notebooks/updated/training/`, not .py scripts. Notebooks import the shared helpers one folder up (`evaluation.py`, `score_new_model.py`, `legacy_features.py`) with `sys.path.insert(0, '..')` instead of copying them; `model-eval.ipynb` stays in `updated/`
- Write notebook paths as plain relative strings from the notebook's folder (`'../../../../data/laps_v1.csv'` from `training/`), not `os.path.join`
- Score every new model with `evaluate_new_model()` so its rows land in `model_results.csv` next to the baselines
- Save each model in its own folder under `backend/src/model/` (e.g. `universal_xgboost/`), with a config that lists its feature columns and anything `main.py` needs to build inputs

## Simulation

- Replay backend: `app/services/replay_service.py`, `app/api/replay.py` and `app/api/ws.py`; track and frame processing in `backend/src/track.py`, `frames.py` and `processor.py`
- Replay viewer and what-if UI: `frontend/src/components/simulation/` with `lib/whatIfFromSession.ts` and `lib/whatIfHistorical.ts`
- Race prediction comes from `/api/predict/race` in `main.py`; test simulation logic for model scoring in `backend/notebooks/updated/race_simulation.py`

## Live Feature

- OpenF1 data comes through `app/services/openf1_service.py`, `openf1_stream.py` and `live_engine.py`, served by `app/api/live.py`
- Frontend: `frontend/src/components/live/` with `lib/liveStream.ts` and `lib/useLiveDrivers.ts`
- Without OpenF1 credentials the feed is limited to 28 requests a minute (`OPENF1_MAX_PER_MIN`)

## Calendar

- There's no calendar page yet: add it as `frontend/src/app/calendar/`, following the other pages
- Reuse `lib/weekendStatus.ts` and `lib/simulationSchedule.ts` for schedule logic, and `/api/weather/{circuit_ref}` in `main.py` for forecasts

## Gotchas

- `data/f1.csv` and the other CSVs are in Git LFS (`git lfs pull`); `model_results.csv` is kept as plain text on purpose
- The README still mentions `backend/data/` and `backend/src/train/`: data now lives in `data/` at the repo root and models in `backend/src/model/`
- `score_new_model.py`'s default data path and `model-eval.ipynb`'s `DATA_PATH` still point at `backend/data/f1.csv`, which no longer exists; pass `'../../../data/f1.csv'`
- People edit notebooks by hand: change cells in place and never regenerate a notebook from scratch
- `/api/predict/*` uses the hard-coded `DRIVERS_2026` grid, assumes no pit stops, and treats tyre age as the lap number (#79)
- CI only checks the frontend; nothing tests the backend automatically
