<div align="center">
  <img src="logo.jpg" alt="TrackSense logo" width="500" />
</div>

**TrackSense** is a Formula 1 race intelligence platform built for fans, analysts, and developers who want more than static race summaries. It turns raw session data into an interactive analysis workspace where users can load real events, inspect telemetry behavior, control replay flow in real time, and explore predictive outcomes for upcoming scenarios. By combining data processing, simulation controls, and visual exploration in one system, TrackSense helps users move from simply viewing race results to actively understanding how pace, consistency, and race context shape performance.

## **Why This Project Is Different**

Most race dashboards show static charts after the event. TrackSense focuses on live interaction with session state and adds an explicit AI layer built around three complementary methods: statistical modeling, supervised learning, and simulation forecasting. The backend manages replay state, telemetry frames, and insight generation, while the frontend presents this through a control room style interface built for exploration.

The statistical modeling layer is designed around a custom ELO system that updates driver and constructor ratings after each result, teammate comparison, and reliability signal. These evolving ratings become a dynamic performance baseline that can feed prediction pipelines.

The supervised learning layer predicts race outcomes such as win probability, podium likelihood, and points finishes. It is designed to use features from qualifying performance, circuit history, weather conditions, and tire strategy, with ensemble methods such as XGBoost and other tree models from Scikit learn.

The simulation forecasting layer supports interactive what if analysis. Users can change race context variables such as weather shifts, safety car periods, and pit timing, then inspect how forecasted outcomes move under each scenario.

## **Feature Profile**

### **1) Session Operations**

- Load race, qualifying, or sprint sessions from FastF1 data
- Query available rounds by season
- Pull reference lap profiles for normalized lap study
- Track session metadata such as event, frame count, and duration

### **2) Replay Engine**

- Frame stream support for animated race playback
- Stateful playback controls: play, pause, restart, seek, and speed adjustment
- Shared replay state that can be consumed by API calls and WebSocket clients

### **3) Telemetry and Insight Layer**

- Per frame driver position and movement extraction
- Driver insight endpoint for focused driver context
- Track insight endpoint for field level position mapping
- Qualifying summary and segment level retrieval by driver code

### **4) Weather and Circuit Context**

- Circuit catalog endpoint used for selector workflows
- Live weather pull by circuit reference
- Circuit location mapping used by simulation and preview flows

### **5) AI and Prediction Framework**

- Statistical modeling with a custom ELO rating system for drivers and constructors
- Dynamic updates based on race results, teammate comparisons, and reliability factors
- ELO ratings used as evolving performance signals for prediction tasks

### **6) Supervised Learning Pipeline**

- Outcome prediction targets include win probability, podium probability, and points finish probability
- Feature space includes qualifying form, historical circuit performance, weather context, and tire strategy
- Model family includes XGBoost and tree based methods from Scikit learn
- Training design uses historical race data from early Formula 1 seasons to current seasons

### **7) Scenario Simulation and Forecasting**

- Interactive what if workflows for race condition changes
- Inputs include weather changes, safety car deployment, and pit stop timing choices
- Simulation output shows projected movement in race outcomes under alternate scenarios

### **8) Frontend Experience**

- Dedicated pages for simulation, live, telemetry, ELO, performance (Formulytics), drivers, constructors, circuits, garage, and about
- Shared API and WebSocket client layer in `frontend/src/lib`
- Rich simulation interface with session selection, track rendering, and control actions
- 3D garage with interactive car models (Three.js)
- Live session view backed by OpenF1

## **Technology Stack**

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, Three.js
- **Backend:** FastAPI, Uvicorn, Pydantic
- **Database:** PostgreSQL, SQLAlchemy, psycopg
- **Data and ML:** FastF1, OpenF1, Pandas, NumPy, SciPy, scikit learn, XGBoost, Optuna, joblib
- **Streaming:** Native WebSocket support

## **Architecture Map**

```bash
tracksense/
├── backend/
│   ├── requirements.txt    # Python dependencies
│   ├── data/kaggle/        # Historical F1 CSVs loaded into PostgreSQL
│   ├── notebooks/          # Exploration and modeling notebooks
│   └── src/
│       ├── main.py         # FastAPI app startup (run from this folder)
│       ├── app/
│       │   ├── api/        # Routes: session, replay, qualifying, insights, live, standings, websocket
│       │   ├── services/   # Replay, telemetry, OpenF1, standings, stream, and insight logic
│       │   ├── models/     # Request and response schemas
│       │   └── lib/        # Shared helpers
│       ├── database/       # Connection, schema (models.py), and CSV loader (load_data.py)
│       └── train/          # Model training and serialized artifacts
│
├── frontend/
│   ├── package.json        # Frontend scripts and dependencies
│   └── src/
│       ├── app/            # Next.js App Router pages
│       ├── components/     # Shared user interface components
│       ├── lib/            # API, WebSocket, and data helpers
│       └── data/           # Static data used by pages
│
├── docs/                   # Architecture notes and data documentation
└── .env-example            # Example backend environment file
```

## **Local Development Setup**

### **Prerequisites**

- Python 3.12 (pinned in `.python-version`; other versions can break the pinned packages)
- Node.js 18+ (Node.js 20 LTS recommended)
- npm 9+
- PostgreSQL 16+ (see Database Setup below)

### **Run Backend**

```bash
cd backend
python3.12 -m venv .venv
```

On Windows, use `py -3.12 -m venv .venv`. See [`backend/README.md`](backend/README.md) for the short version of these steps.

Activate environment:

- **Windows PowerShell:** `.venv\Scripts\Activate.ps1`
- **macOS or Linux:** `source .venv/bin/activate`

Install dependencies, then start the API from `backend/src`:

```bash
pip install -r requirements.txt
cd src
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Optional environment variables (in `.env`): `F1_USERNAME` / `F1_PASSWORD` for FastF1, and `OPENF1_TOKEN` (or `OPENF1_USERNAME` / `OPENF1_PASSWORD`) for the live feed.

Docs:

- `http://localhost:8000/docs`
- `http://localhost:8000/redoc`

### **Database Setup**

The historical F1 data in `backend/data/` (seasons, drivers, races, results, lap times, pit stops, and more) is loaded into a local PostgreSQL database. Each developer builds their own copy from the CSVs, so everyone ends up with the same data. Docker is not required.

**1. Install PostgreSQL**

- **Windows:** download the installer from [postgresql.org/download/windows](https://www.postgresql.org/download/windows/), or run `winget install -e --id PostgreSQL.PostgreSQL.18 --interactive`. Set a password for the `postgres` user, keep port `5432`, and cancel Stack Builder at the end since no add-ons are needed.
- **macOS:** see the macOS steps below
- **Linux:** install `postgresql` from your package manager and start the service

**macOS with Homebrew**

```bash
brew install postgresql@18
brew services start postgresql@18

# postgresql@18 does not add its commands to the PATH, so add them (zsh is the macOS default shell)
echo 'export PATH="$(brew --prefix postgresql@18)/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

Homebrew does not create a `postgres` user. It makes your Mac login name the database superuser instead, so `-U postgres` fails with `role "postgres" does not exist`. Create the `postgres` user and give it a password, so the rest of this guide works the same on every OS:

```bash
createuser -s postgres
psql -d postgres -c "\password postgres"
```

On a Mac, use `python3` in place of `python` when creating the virtual environment (`python3 -m venv .venv`). If you prefer an app to Homebrew, [Postgres.app](https://postgresapp.com/) works too. Follow its instructions to add the command line tools to your PATH, then run the two commands above.

**2. Create the database**

```bash
createdb -U postgres tracksense
```

On Windows, `createdb` is not on the PATH by default, so use the full path:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\createdb.exe" -U postgres tracksense
```

You will be asked for the `postgres` password. Nothing appears while you type, which is normal.

**3. Configure the connection**

From the repo root, copy the example file to `backend/.env` and put your own password in it:

```bash
cp .env-example backend/.env      # Windows PowerShell: Copy-Item .env-example backend\.env
```

```env
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/tracksense
```

`.env` is gitignored, so never commit it. If your password contains `@`, `:`, `/`, `#`, or `%`, encode those characters in the URL as `%40`, `%3A`, `%2F`, `%23`, and `%25`.

**4. Create the tables and load the data**

With the backend virtual environment active, from `backend/src`:

```bash
python -m database.load_data
```

This creates 14 tables and loads about 750k rows. It finishes with `Done. 1,171 races in the database.` It is safe to re-run, because each run clears the tables and reloads them from the CSVs.

**5. Verify and explore**

```bash
psql -U postgres -d tracksense -c "SELECT COUNT(*) FROM lap_times;"   # expect 618766
```

To browse the tables visually, use **pgAdmin 4**, which is installed with PostgreSQL on Windows (on macOS, run `brew install --cask pgadmin4`), or the **PostgreSQL** extension by Microsoft for VS Code (`ms-ossdata.vscode-pgsql`). Connect to `localhost:5432` with user `postgres` and database `tracksense`.

**Troubleshooting**

| Error                                                  | Fix                                                                                                                                               |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `password authentication failed`                       | The password in `.env` does not match, or a special character is not URL-encoded                                                                  |
| `database "tracksense" does not exist`                 | Run step 2                                                                                                                                        |
| `connection refused`                                   | PostgreSQL is not running. On Windows, start the `postgresql-x64-18` service in `services.msc`. On macOS, run `brew services start postgresql@18` |
| `role "postgres" does not exist` (macOS)               | Run `createuser -s postgres` from the macOS steps                                                                                                 |
| `command not found: createdb` or `psql` (macOS)        | The PATH step was skipped. Run the `export PATH` line from the macOS steps and open a new terminal                                                |
| `running scripts is disabled` when activating the venv | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once                                                                                    |
| `numpy.core.multiarray failed to import` or other import errors | The venv uses a different Python than 3.12. Delete `backend/.venv` and recreate it with Python 3.12                                     |

The table definitions are in `backend/src/database/schema/models.py`, and a description of the data is in `docs/data.md`.

### **Run Frontend**

```bash
cd frontend
npm install
```

Copy `frontend/.env.example` to `frontend/.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

Start frontend:

```bash
npm run dev
```

Frontend URL: `http://localhost:3000`

## **API Reference**

| Domain              | Method | Endpoint                                         | Purpose                                                          |
| ------------------- | ------ | ------------------------------------------------ | ---------------------------------------------------------------- |
| Core                | `GET`  | `/`                                              | Health check and service metadata                                |
| Core                | `GET`  | `/api/hello`                                     | Basic API reachability check                                     |
| Simulation          | `POST` | `/api/simulation/load-session`                   | Load selected season, round, and session into replay state       |
| Simulation          | `GET`  | `/api/simulation/current-frame`                  | Retrieve current replay frame payload                            |
| Simulation          | `POST` | `/api/simulation/control/play`                   | Start playback                                                   |
| Simulation          | `POST` | `/api/simulation/control/pause`                  | Pause playback                                                   |
| Simulation          | `POST` | `/api/simulation/control/restart`                | Restart playback from beginning                                  |
| Simulation          | `POST` | `/api/simulation/control/seek`                   | Jump to a target frame index                                     |
| Simulation          | `POST` | `/api/simulation/control/speed`                  | Update playback speed                                            |
| Simulation          | `GET`  | `/api/simulation/ref-lap-profile`                | Return normalized reference lap profile                          |
| Simulation          | `GET`  | `/api/simulation/lap-analysis`                   | Lap breakdown analysis for the loaded session                    |
| Simulation          | `GET`  | `/api/simulation/weekend`                        | Race weekend schedule and session info                           |
| Simulation          | `GET`  | `/api/simulation/sessions/{year}`                | List season rounds and events                                    |
| Live                | `GET`  | `/api/live/status`                               | Whether the OpenF1 live feed is configured                       |
| Live                | `GET`  | `/api/live/session`                              | Live session metadata                                            |
| Live                | `GET`  | `/api/live/track`                                | Live track outline                                               |
| Live                | `GET`  | `/api/live/frame`                                | Latest live frame of driver positions                            |
| Standings           | `GET`  | `/api/standings/drivers`                         | Driver championship standings                                    |
| Qualifying          | `GET`  | `/api/qualifying/summary`                        | Retrieve qualifying summary for loaded session                   |
| Qualifying          | `GET`  | `/api/qualifying/driver/{driver_code}/{segment}` | Retrieve telemetry segment data for a driver                     |
| Insights            | `GET`  | `/api/insights/driver`                           | Build live driver insight from current frame                     |
| Insights            | `GET`  | `/api/insights/track`                            | Build live track position insight from current frame             |
| Stream              | `WS`   | `/ws/replay`                                     | Push replay frames over WebSocket for live clients               |

## **Operational Notes**

- The backend must run from `backend/src` so its imports resolve.
- The live endpoints need OpenF1 credentials (see Run Backend).
- First session load can take longer because source data may need to be fetched and cached.
- Some frontend views currently use mock values and can be connected to backend endpoints as APIs expand.

## **Quality and Roadmap**

- Expand backend coverage for all analytics pages
- Add persistence strategy for simulation output storage
- Improve automated tests for API behavior and UI flows
- Add continuous integration checks for linting, typing, and smoke validation
