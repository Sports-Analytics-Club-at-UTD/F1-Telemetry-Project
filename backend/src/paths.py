from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
FASTF1_CACHE_DIR = DATA_DIR / ".fastf1-cache"
RACE_CACHE_DIR = DATA_DIR / "race_cache"
RACE_PARQUET_DIR = DATA_DIR / "race_parquet"
