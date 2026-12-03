import logging
import os 
from pathlib import Path
from dotenv import find_dotenv, load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from app.api.insights import router as insights_router
from app.api.live import router as live_router
from app.api.standings import router as standings_router
from app.api.qualifying import router as qualifying_router
from app.api.replay import router as replay_router
from app.api.session import router as session_router
from app.api.ws import router as ws_router
from app.core.cors import parse_cors_origins
import xgboost as xgb
import joblib
import pandas as pd
import numpy as np

# FastF1 reads F1_USERNAME / F1_PASSWORD from the environment; pick them up from the repo .env
load_dotenv(find_dotenv(usecwd=True))

# Our modules log through `logging`; send it to stderr so it shows up in deployed logs.
# LOG_LEVEL=DEBUG adds per-driver and per-lap progress while a session is built.
logging.basicConfig(
    level=os.environ.get("LOG_LEVEL", "INFO").upper(),
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger("main")

app = FastAPI(title="F1 Simulation", version="1.0.0")
# Origins the browser may call us from: CORS_ORIGINS in .env, local dev servers by default
CORS_ORIGINS = parse_cors_origins(os.environ.get("CORS_ORIGINS"))
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    # Browsers refuse credentials with a wildcard origin
    allow_credentials="*" not in CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(session_router)
app.include_router(replay_router)
app.include_router(qualifying_router)
app.include_router(insights_router)
app.include_router(ws_router)
app.include_router(live_router)
app.include_router(standings_router)

@app.get("/")
async def root():
    return {"status": "ok", "service": "F1 Simulation API"}

@app.get("/api/hello")
async def hello():
    return {"message": "TrackSense API"}

if __name__ == "__main__":
    use_reload = os.environ.get("F1_API_RELOAD", "").strip().lower() in ("1", "true", "yes")
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=use_reload,
        log_level="info",
    )

# ══════════════════════════════════════════════════════
# LOAD MODELS AT STARTUP
# ══════════════════════════════════════════════════════

# Universal model (#13): one XGBoost model for every lap, trained in
# backend/notebooks/updated/train_universal_model.ipynb
MODEL_DIR = Path(__file__).resolve().parent / "model" / "universal_xgboost"

universal_model = xgb.XGBRegressor()
universal_model.load_model(MODEL_DIR / "universal_xgb.json")
universal_config = joblib.load(MODEL_DIR / "universal_xgb_config.pkl")

FEATURE_COLS = universal_config['feature_cols']
BASELINE     = universal_config['baseline']      # the model predicts lap time minus this column
CIRCUITS     = universal_config['circuits']      # circuit_ref     -> circuit ids and round
DRIVERS      = universal_config['drivers']       # driver_ref      -> driver ids
CONSTRUCTORS = universal_config['constructors']  # constructor_ref -> team ids and pace
MEDIANS      = universal_config['medians']       # training medians for anything unknown

# Same as the training pipeline (legacy_features.clean_tyre_data)
COMPOUND_MAP = {
    'UNKNOWN': 0, 'WET': 1, 'INTERMEDIATE': 2, 'HARD': 3,
    'MEDIUM': 4, 'SOFT': 5, 'SUPERSOFT': 6, 'ULTRASOFT': 7, 'HYPERSOFT': 8,
}

# ══════════════════════════════════════════════════════
# 2026 DRIVER GRID
# ══════════════════════════════════════════════════════

DRIVERS_2026 = [
    {"driver_ref": "antonelli",      "constructor_ref": "mercedes",     "constructor_id": "mercedes",     "grid": 1,  "quali": 1},
    {"driver_ref": "hamilton",       "constructor_ref": "ferrari",      "constructor_id": "ferrari",      "grid": 2,  "quali": 2},
    {"driver_ref": "russell",        "constructor_ref": "mercedes",     "constructor_id": "mercedes",     "grid": 3,  "quali": 3},
    {"driver_ref": "leclerc",        "constructor_ref": "ferrari",      "constructor_id": "ferrari",      "grid": 4,  "quali": 4},
    {"driver_ref": "norris",         "constructor_ref": "mclaren",      "constructor_id": "mclaren",      "grid": 5,  "quali": 5},
    {"driver_ref": "piastri",        "constructor_ref": "mclaren",      "constructor_id": "mclaren",      "grid": 6,  "quali": 6},
    {"driver_ref": "max_verstappen", "constructor_ref": "red_bull",     "constructor_id": "red_bull",     "grid": 7,  "quali": 7},
    {"driver_ref": "gasly",          "constructor_ref": "alpine",       "constructor_id": "alpine",       "grid": 8,  "quali": 8},
    {"driver_ref": "hadjar",         "constructor_ref": "red_bull",     "constructor_id": "red_bull",     "grid": 9,  "quali": 9},
    {"driver_ref": "lawson",         "constructor_ref": "rb",           "constructor_id": "rb",           "grid": 10, "quali": 10},
    {"driver_ref": "bearman",        "constructor_ref": "haas",         "constructor_id": "haas",         "grid": 11, "quali": 11},
    {"driver_ref": "colapinto",      "constructor_ref": "alpine",       "constructor_id": "alpine",       "grid": 12, "quali": 12},
    {"driver_ref": "lindblad",       "constructor_ref": "rb",           "constructor_id": "rb",           "grid": 13, "quali": 13, "data_ref": "arvid_lindblad"},
    {"driver_ref": "sainz",          "constructor_ref": "williams",     "constructor_id": "williams",     "grid": 14, "quali": 14},
    {"driver_ref": "albon",          "constructor_ref": "williams",     "constructor_id": "williams",     "grid": 15, "quali": 15},
    {"driver_ref": "ocon",           "constructor_ref": "haas",         "constructor_id": "haas",         "grid": 16, "quali": 16},
    {"driver_ref": "bortoleto",      "constructor_ref": "audi",         "constructor_id": "audi",         "grid": 17, "quali": 17},
    {"driver_ref": "alonso",         "constructor_ref": "aston_martin", "constructor_id": "aston_martin", "grid": 18, "quali": 18},
    {"driver_ref": "hulkenberg",     "constructor_ref": "audi",         "constructor_id": "audi",         "grid": 19, "quali": 19},
    {"driver_ref": "bottas",         "constructor_ref": "cadillac",     "constructor_id": "cadillac",     "grid": 20, "quali": 20},
    {"driver_ref": "perez",          "constructor_ref": "cadillac",     "constructor_id": "cadillac",     "grid": 21, "quali": 21},
    {"driver_ref": "stroll",         "constructor_ref": "aston_martin", "constructor_id": "aston_martin", "grid": 22, "quali": 22},
]

# Circuit → lat/lng for weather API
CIRCUIT_LOCATIONS = {
    "bahrain":        {"lat": 26.0325, "lng": 50.5106,  "name": "Bahrain",         "total_laps": 57},
    "jeddah":         {"lat": 21.6319, "lng": 39.1044,  "name": "Saudi Arabia",    "total_laps": 50},
    "albert_park":    {"lat": -37.8497,"lng": 144.9680, "name": "Australia",       "total_laps": 58},
    "suzuka":         {"lat": 34.8431, "lng": 136.5407, "name": "Japan",           "total_laps": 53},
    "shanghai":       {"lat": 31.3389, "lng": 121.2197, "name": "China",           "total_laps": 56},
    "miami":          {"lat": 25.9581, "lng": -80.2389, "name": "Miami",           "total_laps": 57},
    "imola":          {"lat": 44.3439, "lng": 11.7167,  "name": "Emilia Romagna",  "total_laps": 63},
    "monaco":         {"lat": 43.7347, "lng": 7.4206,   "name": "Monaco",          "total_laps": 78},
    "villeneuve":     {"lat": 45.5000, "lng": -73.5228, "name": "Canada",          "total_laps": 70},
    "catalunya":      {"lat": 41.5700, "lng": 2.2611,   "name": "Spain",           "total_laps": 66},
    "red_bull_ring":  {"lat": 47.2197, "lng": 14.7647,  "name": "Austria",         "total_laps": 71},
    "silverstone":    {"lat": 52.0786, "lng": -1.0169,  "name": "Great Britain",   "total_laps": 52},
    "hungaroring":    {"lat": 47.5789, "lng": 19.2486,  "name": "Hungary",         "total_laps": 70},
    "spa":            {"lat": 50.4372, "lng": 5.9714,   "name": "Belgium",         "total_laps": 44},
    "zandvoort":      {"lat": 52.3888, "lng": 4.5409,   "name": "Netherlands",     "total_laps": 72},
    "monza":          {"lat": 45.6156, "lng": 9.2811,   "name": "Italy",           "total_laps": 53},
    "baku":           {"lat": 40.3725, "lng": 49.8533,  "name": "Azerbaijan",      "total_laps": 51},
    "marina_bay":     {"lat": 1.2914,  "lng": 103.8640, "name": "Singapore",       "total_laps": 62},
    "americas":       {"lat": 30.1328, "lng": -97.6411, "name": "USA",             "total_laps": 56},
    "rodriguez":      {"lat": 19.4042, "lng": -99.0907, "name": "Mexico",          "total_laps": 71},
    "interlagos":     {"lat": -23.7036,"lng": -46.6997, "name": "Brazil",          "total_laps": 71},
    "vegas":          {"lat": 36.1699, "lng": -115.1398,"name": "Las Vegas",       "total_laps": 50},
    "losail":         {"lat": 25.4900, "lng": 51.4536,  "name": "Qatar",           "total_laps": 57},
    "yas_marina":     {"lat": 24.4672, "lng": 54.6031,  "name": "Abu Dhabi",       "total_laps": 58},
}

# ══════════════════════════════════════════════════════
# INPUT CHECKS
# ══════════════════════════════════════════════════════

logger = logging.getLogger("main")

# Compounds a caller may ask for; UNKNOWN is only for laps with missing tyre data in training
VALID_COMPOUNDS = [c for c in COMPOUND_MAP if c != 'UNKNOWN']

def driver_data_ref(d: dict) -> str:
    return d.get('data_ref', d['driver_ref'])

def unknown_inputs(d: dict) -> list:
    """Which of a grid entry's driver and team the model has no data for (they fall back to training medians)."""
    missing = []
    if driver_data_ref(d) not in DRIVERS:
        missing.append('driver')
    if d['constructor_ref'] not in CONSTRUCTORS:
        missing.append('constructor')
    return missing

def check_prediction_inputs(circuit_ref: str, compound: str) -> None:
    """Refuse a circuit or compound the model can't use, instead of predicting with made-up values."""
    if circuit_ref not in CIRCUITS:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown circuit '{circuit_ref}': the model has no data for it. See /api/circuits.",
        )
    if compound.upper() not in VALID_COMPOUNDS:
        raise HTTPException(
            status_code=422,
            detail=f"Unknown compound '{compound}'. Use one of: {', '.join(VALID_COMPOUNDS)}.",
        )

# Say at startup if the grid has drivers or teams the model doesn't know
for _entry in DRIVERS_2026:
    _missing = unknown_inputs(_entry)
    if _missing:
        logger.warning(
            "Model has no data for %s (%s): predictions use training medians for the %s",
            _entry['driver_ref'], _entry['constructor_ref'], " and ".join(_missing),
        )
for _ref in CIRCUIT_LOCATIONS:
    if _ref not in CIRCUITS:
        logger.warning("Circuit %s is listed in /api/circuits but the model has no data for it", _ref)

# ══════════════════════════════════════════════════════
# HELPERS
# ══════════════════════════════════════════════════════

def fmt_ms(ms: float) -> str:
    s = ms / 1000
    return f"{int(s // 60)}:{s % 60:06.3f}"

def build_row(
    d: dict, circuit_ref: str, compound: str,
    air_temp: float, track_temp: float,
    humidity: float, wind_speed: float,
    lap: int,
) -> dict:
    """One lap's model inputs for one driver. No pit stops, and tyre age = lap number (#79)."""
    air_temp   = air_temp   if air_temp   is not None else MEDIANS['air_temp']
    track_temp = track_temp if track_temp is not None else MEDIANS['track_temp']
    humidity   = humidity   if humidity   is not None else MEDIANS['humidity']
    wind_speed = wind_speed if wind_speed is not None else MEDIANS['wind_speed']

    # Start from training medians, then fill in what is known about the circuit, driver and team
    row = dict(MEDIANS)
    # Circuit and compound are checked by the endpoints (check_prediction_inputs); an unknown driver
    # or team keeps the medians and is reported per driver as unknown_inputs
    row.update(CIRCUITS[circuit_ref])
    row.update(DRIVERS.get(driver_data_ref(d), {}))
    row.update(CONSTRUCTORS.get(d['constructor_ref'], {}))

    row['lap']                 = lap
    row['is_lap1']             = 1 if lap == 1 else 0
    row['tyre_life']           = lap
    row['tyre_life_squared']   = lap ** 2
    row['compound']            = COMPOUND_MAP[compound.upper()]
    row['grid']                = d['grid']
    row['qualifying_position'] = d['quali']
    row['is_pit_lap']          = 0
    row['is_outlap']           = 0
    row['is_inlap']            = 0
    row['air_temp']            = air_temp
    row['track_temp']          = track_temp
    row['humidity']            = humidity
    row['wind_speed']          = wind_speed
    row['track_air_delta']     = track_temp - air_temp
    row['has_tyre_data']       = 1
    row['has_air_temp']        = 1
    row['has_track_temp']      = 1
    row['has_humidity']        = 1
    row['has_wind_speed']      = 1
    return row


def predict_lap_times(rows: list) -> list:
    """Lap times (ms) for a list of rows from build_row(): the model's output plus the baseline."""
    table = pd.DataFrame(rows)[FEATURE_COLS]
    difference = universal_model.predict(table)
    lap_times = difference + table[BASELINE].to_numpy()
    return [float(lap_ms) for lap_ms in lap_times]


# ══════════════════════════════════════════════════════
# ENDPOINTS
# ══════════════════════════════════════════════════════


@app.get("/api/circuits")
def get_circuits():
    """Return all available circuits for frontend dropdowns."""
    return [
        {"circuit_ref": ref, "name": info["name"], "total_laps": info["total_laps"]}
        for ref, info in CIRCUIT_LOCATIONS.items()
    ]


@app.get("/api/weather/{circuit_ref}")
async def get_weather(circuit_ref: str):
    """
    Fetch live weather for a circuit location.
    Uses Open-Meteo (free, no API key needed).
    """
    import httpx
    loc = CIRCUIT_LOCATIONS.get(circuit_ref)
    if not loc:
        return {"error": "Unknown circuit"}

    try:
        async with httpx.AsyncClient() as client:
            r = await client.get(
                "https://api.open-meteo.com/v1/forecast",
                params={
                    "latitude":              loc["lat"],
                    "longitude":             loc["lng"],
                    "current":               "temperature_2m,relative_humidity_2m,wind_speed_10m",
                    "wind_speed_unit":       "ms",
                    "forecast_days":         1,
                },
                timeout=8,
            )
            data = r.json()
        current    = data["current"]
        air_temp   = current["temperature_2m"]
        humidity   = current["relative_humidity_2m"]
        wind_speed = current["wind_speed_10m"]
        track_temp = round(air_temp + 10, 1)  # estimated proxy

        return {
            "circuit_ref": circuit_ref,
            "air_temp":    air_temp,
            "track_temp":  track_temp,
            "humidity":    humidity,
            "wind_speed":  wind_speed,
            "source":      "open-meteo.com",
        }
    except Exception:
        # Fallback to training medians if weather fetch fails
        logger.warning("Weather fetch failed for %s, using training medians", circuit_ref, exc_info=True)
        return {
            "circuit_ref": circuit_ref,
            "air_temp":    MEDIANS["air_temp"],
            "track_temp":  MEDIANS["track_temp"],
            "humidity":    MEDIANS["humidity"],
            "wind_speed":  MEDIANS["wind_speed"],
            "source":      "fallback",
        }


@app.get("/api/predict/lap1")
def predict_lap1(
    circuit_ref: str,
    compound:    str   = "SOFT",
    air_temp:    float = None,
    track_temp:  float = None,
    humidity:    float = None,
    wind_speed:  float = None,
):
    """Predict lap 1 times for all drivers. Same as /api/predict/lap with lap=1."""
    return predict_single_lap(circuit_ref, 1, compound, air_temp, track_temp, humidity, wind_speed)


@app.get("/api/predict/lap")
def predict_single_lap(
    circuit_ref: str,
    lap:         int,
    compound:    str   = "SOFT",
    air_temp:    float = None,
    track_temp:  float = None,
    humidity:    float = None,
    wind_speed:  float = None,
):
    """Predict one lap's time for all drivers with the universal model."""
    check_prediction_inputs(circuit_ref, compound)
    rows = []
    for d in DRIVERS_2026:
        rows.append(build_row(d, circuit_ref, compound, air_temp, track_temp, humidity, wind_speed, lap))
    predictions = predict_lap_times(rows)

    results = []
    for d, pred in zip(DRIVERS_2026, predictions):
        results.append({
            "driver":        d['driver_ref'],
            "constructor":   d['constructor_ref'],
            "grid":          d['grid'],
            "lap":           lap,
            "predicted_ms":  round(pred),
            "predicted_fmt": fmt_ms(pred),
            # Inputs the model had no data for and filled with training medians; empty when all known
            "unknown_inputs": unknown_inputs(d),
        })

    results.sort(key=lambda x: x['predicted_ms'])
    for i, r in enumerate(results):
        r['predicted_rank'] = i + 1

    return results


@app.get("/api/predict/race")
def predict_race(
    circuit_ref: str,
    total_laps:  int   = None,
    compound:    str   = "SOFT",
    air_temp:    float = None,
    track_temp:  float = None,
    humidity:    float = None,
    wind_speed:  float = None,
):
    """
    Predict the full race for all drivers with the universal model.
    Every lap is predicted at once: the model doesn't use earlier lap times.
    """
    check_prediction_inputs(circuit_ref, compound)
    # Use circuit's known lap count if not provided
    laps = total_laps or CIRCUIT_LOCATIONS.get(circuit_ref, {}).get("total_laps")
    if not laps:
        raise HTTPException(
            status_code=422,
            detail=f"No known lap count for '{circuit_ref}': pass total_laps.",
        )

    # One row per driver per lap, all predicted in one call
    rows = []
    for d in DRIVERS_2026:
        for lap in range(1, laps + 1):
            rows.append(build_row(d, circuit_ref, compound, air_temp, track_temp, humidity, wind_speed, lap))
    predictions = predict_lap_times(rows)

    all_results = []
    for driver_number in range(len(DRIVERS_2026)):
        d = DRIVERS_2026[driver_number]
        lap_times = []
        for lap in range(1, laps + 1):
            lap_ms = predictions[driver_number * laps + lap - 1]
            lap_times.append({"lap": lap, "predicted_ms": round(lap_ms), "predicted_fmt": fmt_ms(lap_ms), "model": "universal"})

        total_ms = sum(lt['predicted_ms'] for lt in lap_times)
        all_results.append({
            "driver":      d['driver_ref'],
            "constructor": d['constructor_ref'],
            "grid":        d['grid'],
            "total_ms":    total_ms,
            "total_fmt":   fmt_ms(total_ms),
            "laps":        lap_times,
            # Inputs the model had no data for and filled with training medians; empty when all known
            "unknown_inputs": unknown_inputs(d),
        })

    all_results.sort(key=lambda x: x['total_ms'])
    for i, r in enumerate(all_results):
        r['predicted_finish'] = i + 1

    return all_results