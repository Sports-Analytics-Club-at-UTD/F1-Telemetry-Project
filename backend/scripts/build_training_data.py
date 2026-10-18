"""Build clean lap-level and time-binned training data from f1.csv.

f1.csv has one row per driver per lap. Only 2018 onwards has real tyre, sector
and weather values; earlier years use fixed placeholders (20.0 C air, 0 ms
sectors, UNKNOWN tyre, ...), which are turned into missing values here.

Four files are written to backend/data (bin width in the name follows
--bin-seconds, 5min by default):
  f1_laps_all_years.csv          one row per driver per lap, 1996 onwards
  f1_laps_2018_onward.csv        as above, 2018 onwards only
  f1_5min_bins_all_years.csv     one row per driver per time bin, 1996 onwards
  f1_5min_bins_2018_onward.csv   as above, 2018 onwards only

The lap files add race-clock columns (elapsed_ms, time_bin) and an
is_slow_lap flag; the binned files have one row per driver per time bin of
the race clock.

A lap is assigned to the bin in which it finishes. Because every driver starts
the race at the same moment, the same time_bin means the same moment in the
race for every driver (unlike lap number, which drifts for lapped cars).

Usage (from backend/):
    python scripts/build_training_data.py --bin-seconds 300
"""

import argparse
from pathlib import Path

import numpy as np
import pandas as pd

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
# First season with real tyre, sector and weather values in f1.csv.
TELEMETRY_YEAR = 2018
# Columns that hold only placeholder values before TELEMETRY_YEAR.
PRE_TELEMETRY_PLACEHOLDERS = [
    "air_temp", "track_temp", "humidity", "wind_speed", "wind_direction",
    "tyre_life",
]

# Columns that are mostly empty, duplicated elsewhere, or only useful as labels.
DROP_COLS = [
    "reaction_time_ms",  # only ~2% filled in, even after 2018
    "has_lap_data",
    "pit_time",  # time-of-day string, pit_ms holds the duration
    "duration",  # string copy of pit_ms
    "driver_forename",
    "driver_surname",
    "circuit_ref",
    "driver_ref",
]

# Laps slower than this multiple of the race's median lap are flagged
# (safety car, red flag, pit in/out laps, lap 1).
SLOW_LAP_FACTOR = 1.25


def load_laps(path: Path) -> pd.DataFrame:
    df = pd.read_csv(path, low_memory=False, na_values=[r"\N"])
    df = df.drop(columns=[c for c in DROP_COLS if c in df.columns])

    # Placeholders -> missing, so models don't learn from fake values.
    for col in ["sector1_ms", "sector2_ms", "sector3_ms"]:
        df.loc[df[col] <= 0, col] = np.nan
    df.loc[df["compound"] == "UNKNOWN", "compound"] = np.nan
    df.loc[df["year"] < TELEMETRY_YEAR, PRE_TELEMETRY_PLACEHOLDERS] = np.nan

    df = df.sort_values(["race_id", "driver_id", "lap"]).reset_index(drop=True)
    return df


def add_race_clock(df: pd.DataFrame, bin_ms: int) -> pd.DataFrame:
    grp = df.groupby(["race_id", "driver_id"])["lap_time_ms"]
    df["elapsed_ms"] = grp.cumsum()  # race clock at the end of this lap
    df["lap_start_ms"] = df["elapsed_ms"] - df["lap_time_ms"]
    df["time_bin"] = (df["elapsed_ms"] // bin_ms).astype(int)
    df["time_bin_start_s"] = df["time_bin"] * bin_ms // 1000

    race_median = df.groupby("race_id")["lap_time_ms"].transform("median")
    df["lap_time_rel_median"] = df["lap_time_ms"] / race_median
    df["is_slow_lap"] = (df["lap_time_rel_median"] > SLOW_LAP_FACTOR).astype(int)
    return df


def bin_laps(df: pd.DataFrame) -> pd.DataFrame:
    keys = ["race_id", "driver_id", "time_bin"]

    # Race-level fields are constant per driver per race: take the first value.
    static_cols = [
        "year", "round", "circuit_id", "circuit_name", "location", "country",
        "driver_code", "birth_date", "constructor_id", "constructor_ref",
        "constructor_name", "race_name", "grid", "position", "points", "laps",
        "race_time_ms", "rank", "fastest_lap_speed", "status",
        "qualifying_position", "sprint_position", "sprint_points", "sprint_ms",
        "sprint_grid", "lat", "lng", "alt", "time_bin_start_s",
    ]
    static_cols = [c for c in static_cols if c in df.columns]

    agg = {c: (c, "first") for c in static_cols}
    agg.update(
        laps_in_bin=("lap", "size"),
        first_lap=("lap", "min"),
        last_lap=("lap", "max"),
        elapsed_ms_end=("elapsed_ms", "max"),
        lap_time_mean_ms=("lap_time_ms", "mean"),
        lap_time_min_ms=("lap_time_ms", "min"),
        lap_time_max_ms=("lap_time_ms", "max"),
        lap_time_rel_median_mean=("lap_time_rel_median", "mean"),
        slow_laps=("is_slow_lap", "sum"),
        sector1_mean_ms=("sector1_ms", "mean"),
        sector2_mean_ms=("sector2_ms", "mean"),
        sector3_mean_ms=("sector3_ms", "mean"),
        position_end=("position_on_lap", "last"),
        position_start=("position_on_lap", "first"),
        gap_to_leader_ms_end=("gap_to_leader_ms", "last"),
        constructor_avg_lap_time=("constructor_avg_lap_time", "mean"),
        pitted=("pitted_this_lap", "max"),
        pit_ms=("pit_ms", "sum"),
        stops_so_far=("stop", "max"),
        compound=("compound", "last"),
        tyre_life_end=("tyre_life", "max"),
        air_temp=("air_temp", "mean"),
        track_temp=("track_temp", "mean"),
        humidity=("humidity", "mean"),
        wind_speed=("wind_speed", "mean"),
        wind_direction=("wind_direction", "mean"),
        laps_completed_by_driver=("laps_completed_by_driver", "max"),
    )
    return df.groupby(keys, sort=True).agg(**agg).reset_index()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--bin-seconds", type=int, default=300,
                        help="width of each race-clock bin in seconds (default 300)")
    parser.add_argument("--input", type=Path, default=DATA_DIR / "f1.csv")
    parser.add_argument("--out-dir", type=Path, default=DATA_DIR)
    args = parser.parse_args()

    all_laps = add_race_clock(load_laps(args.input), args.bin_seconds * 1000)
    all_binned = bin_laps(all_laps)

    secs = args.bin_seconds
    bins = f"{secs // 60}min_bins" if secs % 60 == 0 else f"{secs}s_bins"
    recent = f"{TELEMETRY_YEAR}_onward"
    outputs = {
        "f1_laps_all_years.csv": all_laps,
        f"f1_laps_{recent}.csv": all_laps[all_laps["year"] >= TELEMETRY_YEAR],
        f"f1_{bins}_all_years.csv": all_binned,
        f"f1_{bins}_{recent}.csv": all_binned[all_binned["year"] >= TELEMETRY_YEAR],
    }
    for name, df in outputs.items():
        path = args.out_dir / name
        df.to_csv(path, index=False)
        print(f"{name:<30} {len(df):>7,} rows x {df.shape[1]} cols, "
              f"{df['race_id'].nunique()} races")


if __name__ == "__main__":
    main()
