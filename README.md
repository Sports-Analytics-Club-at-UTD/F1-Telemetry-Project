<div align="center">
  <img src="logo.jpg" alt="TrackSense logo" width="500" />
  <p><b>Formula 1 replays, live timing and race predictions in one app.</b></p>
</div>

TrackSense puts you on the pit wall. Replay races from 2018 onwards car by car, follow a session as it happens, ask what would have changed the result, and walk around this season's cars in 3D.

**Features**

- **Race replay:** watch every car move around the circuit, with play, pause, seek and speed controls, a timing tower, tyre data and a lap-by-lap breakdown for each driver
- **Qualifying analysis:** results, plus telemetry from each driver's fastest lap in Q1, Q2 and Q3
- **Live timing:** track map, gaps, pit stops, race control messages and team radio during a session
- **What-if scenarios:** change the conditions of a past race and see how the finishing order moves
- **Race predictions:** lap and race times for the whole grid from a machine learning model, adjusted for circuit, tyre and weather
- **3D garage:** nine 2026 cars you can rotate and take apart, plus a wind tunnel view that shows how air flows over them
- **Drivers, teams and circuits:** championship standings, profiles, track maps and ELO ratings

**Built with**

| Layer | Tools |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Three.js |
| Backend | Python 3.12, FastAPI, WebSockets, pandas, NumPy |
| Machine learning | XGBoost, PyTorch, scikit-learn, Optuna |
| Data | FastF1, OpenF1, Jolpica, Open-Meteo |

**Get started**

You need Python 3.12, Node.js 20.9 or newer, and Git LFS.

```bash
git clone https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project.git
cd F1-Telemetry-Project
git lfs install
git lfs pull
```

Start the backend:

```bash
cd backend
python3.12 -m venv .venv          # Windows: py -3.12 -m venv .venv
source .venv/bin/activate         # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd src
uvicorn main:app --port 8000
```

Then start the frontend in a second terminal, from the repo root:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. TrackSense processes a race the first time you open it, which takes about 10 minutes, then saves it so it opens in under 30 seconds after that.

Optional settings, such as the logins for the newest races and for live sessions, are in the [backend guide](backend/README.md). The [frontend guide](frontend/README.md) covers the web app and how the 3D cars are built.

**How the predictions work**

One XGBoost model predicts every lap for every driver, and the laps add up to a race time. We trained it alongside LSTM, TCN and TFT neural networks and scored them all on the same 2025 and 2026 races. The full results are in [model_results.csv](backend/notebooks/updated/model_results.csv), and the training notebooks are in [backend/notebooks/updated/training](backend/notebooks/updated/training).

**Project layout**

| Folder | What's inside |
| --- | --- |
| `backend/src` | API, replay engine, live feed and saved models |
| `backend/notebooks` | Model training and evaluation |
| `frontend/src` | Pages, components and the API client |
| `data` | Race datasets and the original 3D car files |
| `docs` | [Data guide](docs/data.md) and [simulation architecture](docs/3d-simulation-architecture.md) |
| `tests` | Backend tests |

**Contributing**

Create a branch, open a pull request into `main` and link its issue. The [backend](backend/README.md) and [frontend](frontend/README.md) guides list the checks to run first. Please follow the [code of conduct](CODE_OF_CONDUCT.md).

**Credits**

Built by the [TrackSense team](CONTRIBUTING.md) at the Sports Analytics Club at UTD. The car models are by Tyler_Dave and the car interior is by TheoDevF12, both from Sketchfab and used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with changes. TrackSense is an unofficial project and is not associated with Formula 1.

Released under the [Apache License 2.0](LICENSE.md).
