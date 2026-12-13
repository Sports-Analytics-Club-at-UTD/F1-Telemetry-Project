<div align="center">
  <img src="logo.jpg" alt="TrackSense logo" width="500" />
</div>

TrackSense is a Formula 1 analysis app. You can replay real sessions on a track map, follow a live session through OpenF1, predict lap and race times with an XGBoost model, and browse drivers, teams, circuits and 3D car models. It is a FastAPI backend with a Next.js frontend, and models trained in Jupyter notebooks. Historical data can be loaded into PostgreSQL, but no page reads from the database yet (#66).

What each page does today:

| Page                            | What it shows                                                                                                                   | Data                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Simulation                      | Replay of a loaded race, qualifying or sprint session with play, pause, seek and speed controls, lap analysis and what-if views | FastF1 through the backend             |
| Live                            | Track map, timing, team radio, pit stops and race control for the current session                                               | OpenF1 through the backend             |
| Garage                          | 3D car models (Three.js) and a wind tunnel view                                                                                 | GLB files in `frontend/public/models/` |
| Drivers                         | Driver profiles and championship standings                                                                                      | Jolpica through the backend, plus static data in `frontend/src/data/` |
| Constructors, Circuits          | Profiles, stats and track maps                                                                                                  | Static data in `frontend/src/data/`    |
| ELO, Formulytics                | Driver ratings, model accuracy and feature importance                                                                           | Static numbers, not live (#215, #217)  |
| Performance                     | Head-to-head lap comparison                                                                                                     | Generated demo laps, not real ones (#216) |
| Telemetry                       | Placeholder                                                                                                                     | Coming soon                            |

The prediction endpoints (`/api/predict/lap1`, `/lap` and `/race`) use one XGBoost lap-time model from `backend/src/model/universal_xgboost/`. Known limits: the grid is the hard-coded `DRIVERS_2026` list (#78), and there are no pit stops, so tyre age is taken as the lap number (#79). The other folders in `backend/src/model/` (LSTM, TCN, TFT) are notebook experiments the API does not load.

The first load of a race takes about 10 minutes, and the whole backend stops answering until it finishes (#72, #124). After that the race is cached on disk and loads in about 25 seconds, so open the races you want to show before a demo.

Quick start, assuming Python 3.12, Node.js 20.9+ and Git LFS are installed. PostgreSQL is only needed for database work:

1. Get the data. Every CSV in `data/` is stored in Git LFS, so run `git lfs install` and `git lfs pull` after cloning.
2. Set up the backend by following [backend/README.md](backend/README.md). The API runs on http://localhost:8000 with docs at `/docs`.
3. Start the frontend by following [frontend/README.md](frontend/README.md). The app runs on http://localhost:3000.

Repository layout:

```
tracksense/
├── backend/
│   ├── requirements.txt          # pinned Python dependencies
│   ├── notebooks/updated/        # shared evaluation helpers and model_results.csv
│   │   └── training/             # training notebooks, one per model
│   └── src/                      # run the API from here
│       ├── main.py               # app startup, circuits, weather and prediction endpoints
│       ├── paths.py              # data and cache folders
│       ├── track.py, frames.py, processor.py   # replay track and frame processing
│       ├── app/api/              # routes
│       ├── app/services/         # replay, OpenF1, standings and insight logic
│       ├── app/models/schemas.py # request and response schemas
│       ├── database/             # connection, table definitions and CSV loader
│       └── model/                # saved models, one folder each
├── frontend/
│   ├── scripts/prepare-cars.mjs  # builds the garage GLBs (npm run cars)
│   └── src/                      # app/, components/, lib/, data/
├── data/                         # f1.csv, laps_v1.csv and kaggle/ CSVs (Git LFS), raw car models
├── docs/                         # data.md, issues.md and design notes
└── tests/                        # backend unittest suite
```

Run the backend tests from the repo root with `backend/.venv/Scripts/python -m unittest discover -s tests` (on macOS or Linux, `backend/.venv/bin/python`). CI runs only the frontend checks (ESLint, `tsc` and `next build`) on pull requests into `main`, so run the backend tests yourself before opening a PR.

Work is tracked on the [project board](https://github.com/orgs/Sports-Analytics-Club-at-UTD/projects/3) with one ticket per branch and PR. PRs go into `main` and reference their issue, for example `Closes #13`. The contributors are listed in [CONTRIBUTING.md](CONTRIBUTING.md), and everyone follows the [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). The database is moving to Supabase, so check #55 and #58 before changing the schema.

Licensed under the terms in [LICENSE.md](LICENSE.md).
