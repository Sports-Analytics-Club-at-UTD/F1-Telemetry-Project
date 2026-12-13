The TrackSense backend is a FastAPI server for session replays, the OpenF1 live feed, standings, weather and lap-time predictions. Historical F1 data can be loaded into PostgreSQL from the CSVs in `data/kaggle/` at the repo root, but no endpoint reads from it yet (#66). For an overview of the whole project, see the [root README](../README.md).

Set up Python with version 3.12, which is pinned in [`.python-version`](../.python-version). Every package in `requirements.txt` is pinned to an exact version built for 3.12, so another Python version can break the install.

```bash
cd backend
python3.12 -m venv .venv          # Windows: py -3.12 -m venv .venv
source .venv/bin/activate         # Windows: .venv\Scripts\Activate.ps1
python --version                  # should say 3.12.x
pip install -r requirements.txt
```

Settings come from `backend/.env`. Copy the template from the repo root with `cp ../.env-example .env` (Windows PowerShell: `Copy-Item ..\.env-example .env`) and fill in what you need. The file is gitignored, so never commit it.

| Variable | Needed for | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Loading the database | Not needed to run the API. `postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/tracksense`. URL-encode `@ : / # %` in the password as `%40 %3A %2F %23 %25` |
| `F1_USERNAME`, `F1_PASSWORD` | Recent races in FastF1 | Without them, races that need an F1 account fail to load, and FastF1 may ask for a login in the backend terminal |
| `OPENF1_USERNAME` and `OPENF1_PASSWORD`, or `OPENF1_TOKEN` | Live page | Optional. Prefer the username and password, because a token expires after an hour. Without a login the feed is limited to 28 requests a minute, and OpenF1 can refuse requests while a session is live (#242) |
| `OPENF1_MAX_PER_MIN` | Live page | Optional. Overrides the request budget (55 a minute with credentials, 28 without) |
| `CORS_ORIGINS` | Deployment | Comma-separated frontend origins. Blank allows the local dev servers |
| `LOG_LEVEL` | Debugging | Defaults to `INFO`. `DEBUG` logs per-driver and per-lap progress while a session builds |
| `F1_API_RELOAD` | `python main.py` | Set to `1` to auto-reload when starting with `python main.py` instead of uvicorn |

Skip the database unless you are working on it, because the API runs without one. Each developer builds their own local copy from the CSVs, so everyone ends up with the same data, and Docker is not needed. Make sure you ran `git lfs pull` first, otherwise the CSVs are only small pointer files.

1. Install PostgreSQL 16 or newer. On Windows, use the installer from [postgresql.org](https://www.postgresql.org/download/windows/) or `winget install -e --id PostgreSQL.PostgreSQL.18 --interactive`; set a password for the `postgres` user, keep port `5432`, and skip Stack Builder. On Linux, install `postgresql` from your package manager and start the service.
2. On macOS, use Homebrew. Homebrew makes your login name the superuser instead of creating `postgres`, so the last two commands add that user to match the other platforms.
   ```bash
   brew install postgresql@18
   brew services start postgresql@18
   echo 'export PATH="$(brew --prefix postgresql@18)/bin:$PATH"' >> ~/.zshrc && source ~/.zshrc
   createuser -s postgres
   psql -d postgres -c "\password postgres"
   ```
3. Create the database with `createdb -U postgres tracksense`. On Windows `createdb` is not on the PATH, so run `& "C:\Program Files\PostgreSQL\18\bin\createdb.exe" -U postgres tracksense`. Nothing shows while you type the password, which is normal.
4. Put your password in `DATABASE_URL` in `backend/.env`.
5. Create the tables and load the data from `backend/src` with the venv active, using `python -m database.load_data`. It creates 14 tables and ends with `Done. N races in the database.` You can re-run it at any time, because each run clears the tables and reloads them from the CSVs. For the same reason, never point it at a shared database (#60).
6. Check the load with `psql -U postgres -d tracksense -c "SELECT COUNT(*) FROM races;"`. To browse the tables, use pgAdmin 4 (installed with PostgreSQL on Windows, `brew install --cask pgadmin4` on macOS) or the PostgreSQL extension for VS Code, and connect to `localhost:5432` as `postgres`.

The table definitions are in `src/database/schema/models.py` and the data is described in [docs/data.md](../docs/data.md). Update that doc when tables change. The database is moving to Supabase, so check #55 and #58 before changing the schema.

Start the API from `backend/src`, because the imports assume that folder:

```bash
cd src
uvicorn main:app --reload --port 8000
```

The interactive API docs are at http://localhost:8000/docs. The first load of a race takes about 10 minutes, almost all of it processing telemetry rather than downloading, and every other request waits until it finishes (#72, #124). The result is cached in `data/race_cache/` (about 500 MB a race) and later loads take about 25 seconds. The first qualifying load takes about 25 seconds.

| Area | Method | Endpoint | Purpose |
| --- | --- | --- | --- |
| Core | GET | `/`, `/api/hello` | Health checks |
| Core | GET | `/api/circuits` | Circuit list for selectors |
| Core | GET | `/api/weather/{circuit_ref}` | Current weather at a circuit, from Open-Meteo |
| Predict | GET | `/api/predict/lap1` | Lap 1 time for every driver |
| Predict | GET | `/api/predict/lap` | One lap's time for every driver |
| Predict | GET | `/api/predict/race` | Every lap of a race for every driver |
| Simulation | POST | `/api/simulation/load-session` | Load a season, round and session into the replay |
| Simulation | GET | `/api/simulation/sessions/{year}` | Rounds and events in a season |
| Simulation | GET | `/api/simulation/weekend` | Weekend schedule and session info |
| Simulation | GET | `/api/simulation/current-frame` | Current replay frame |
| Simulation | POST | `/api/simulation/control/play`, `pause`, `restart`, `seek`, `speed` | Replay controls |
| Simulation | GET | `/api/simulation/ref-lap-profile` | Normalized reference lap |
| Simulation | GET | `/api/simulation/lap-analysis` | Lap breakdown for the loaded session |
| Qualifying | GET | `/api/qualifying/summary` | Qualifying summary for the loaded session |
| Qualifying | GET | `/api/qualifying/driver/{driver_code}/{segment}` | One driver's telemetry for Q1, Q2 or Q3 |
| Insights | GET | `/api/insights/driver`, `/api/insights/track` | Driver and track insight from the current frame |
| Live | GET | `/api/live/status` | Whether OpenF1 credentials are set |
| Live | GET | `/api/live/session`, `track`, `frame` | Live session, track outline and driver positions |
| Live | GET | `/api/live/radio`, `laps`, `trace`, `car` | Team radio, laps, a lap's trace and car data |
| Standings | GET | `/api/standings/drivers` | Driver championship standings |
| Stream | WS | `/ws/replay` | Replay frames over WebSocket |
| Stream | WS | `/api/live/ws` | Live frames over WebSocket |

The code is laid out so routes stay thin. Routes live in `src/app/api/`, their logic in `src/app/services/`, request and response schemas in `src/app/models/schemas.py`, and small shared helpers in `src/app/lib/`. Use `src/paths.py` for data and cache folders instead of building paths by hand.

Models are trained in the notebooks in `notebooks/updated/training/`, which import the shared helpers one folder up (`evaluation.py`, `score_new_model.py`, `legacy_features.py`). Score each new model with `evaluate_new_model()` so its results land in `notebooks/updated/model_results.csv` next to the baselines. Save it in its own folder under `src/model/`, with a config listing its feature columns and anything `main.py` needs to build inputs. The evaluation code reads `data/laps_v1.csv`, so run `git lfs pull` first.

Run the tests from the repo root. CI does not run them, so run them before opening a PR.

```bash
backend/.venv/bin/python -m unittest discover -s tests      # Windows: backend\.venv\Scripts\python
```

To add or change a dependency, pin it in `requirements.txt` as `package==x.y.z`, reinstall, run the tests and commit the change.

| Problem | Fix |
| --- | --- |
| `password authentication failed` | The password in `.env` is wrong, or a special character is not URL-encoded |
| `database "tracksense" does not exist` | Run step 3 of the database setup |
| `connection refused` | PostgreSQL is not running. On Windows start the `postgresql-x64-18` service in `services.msc`; on macOS run `brew services start postgresql@18` |
| `role "postgres" does not exist` (macOS) | Run `createuser -s postgres` from step 2 |
| `command not found: createdb` or `psql` (macOS) | The PATH line in step 2 was skipped. Run it and open a new terminal |
| `running scripts is disabled` when activating the venv | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once |
| `numpy.core.multiarray failed to import` or `No module named 'numpy._core'` | The venv uses a Python other than 3.12. Delete `backend/.venv` and recreate it with 3.12 |
| `ModuleNotFoundError: No module named 'app'` | Start uvicorn from `backend/src`, not `backend` |
| Every page hangs while a race loads | Expected for now, see #124. Wait for the load to finish, or load the race once before you need it |
| The loader fails on missing columns or tiny CSVs | The CSVs are still Git LFS pointer files. Run `git lfs pull` |
