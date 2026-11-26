"""
Build data/laps_v1.csv: data/f1.csv (plus the races it is missing) with FastF1 columns added
for every race from 2018 on: stint, track status and safety car / VSC / red flag / yellow flags,
pit in / out laps and the weather at the end of each lap. Every f1.csv column is kept unchanged.

    python build_lap_dataset.py [--races RACE_ID ...] [--out PATH]
    python build_lap_dataset.py --extract-missing [--out PATH]
        (one time: writes data/f1_missing_races.csv)

FastF1 needs F1_USERNAME and F1_PASSWORD in backend/.env.
The FastF1 step takes hours for all seasons. Each race is cached under
data/.fastf1-cache/laps_extra, so a stopped run carries on where it left off.
"""

import argparse
import os
import sys
import time

import pandas as pd
from dotenv import load_dotenv

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'backend', 'src'))
load_dotenv(os.path.join(ROOT, 'backend', '.env'))

DATA = os.path.join(ROOT, 'data')
F1_PATH = os.path.join(DATA, 'f1.csv')
MISSING_PATH = os.path.join(DATA, 'f1_missing_races.csv')
OLD_F1_PATH = os.path.join(ROOT, 'backend', 'data', 'f1.csv')
OUT_PATH = os.path.join(DATA, 'laps_v1.csv')
EXTRA_DIR = os.path.join(DATA, '.fastf1-cache', 'laps_extra')

NA = '\\N'
FIRST_FASTF1_YEAR = 2018
# Races in backend/data/f1.csv that data/f1.csv does not have
MISSING_RACE_IDS = [1002, 1026, 1032, 1041, 1066]
KEY = ['race_id', 'driver_id', 'lap']
FLAG_COLUMNS = ['is_safety_car', 'is_vsc', 'is_red_flag', 'is_yellow']
PIT_COLUMNS = ['pit_in_lap', 'pit_out_lap']
# FastF1 weather column -> column in the dataset
WEATHER_COLUMNS = {
    'AirTemp': 'lap_air_temp',
    'TrackTemp': 'lap_track_temp',
    'Humidity': 'lap_humidity',
    'Rainfall': 'lap_rainfall',
    'WindSpeed': 'lap_wind_speed',
}
WEATHER_NAMES = list(WEATHER_COLUMNS.values())
EXTRA_COLUMNS = ['stint', 'track_status'] + FLAG_COLUMNS + PIT_COLUMNS + WEATHER_NAMES
# Qualifying column in kaggle qualifying.csv -> column in f1.csv
QUALIFYING_COLUMNS = {'q1': 'q1_ms', 'q2': 'q2_ms', 'q3': 'q3_ms'}
PRACTICE_COLUMNS = ['fp1_best_ms', 'fp2_best_ms', 'fp3_best_ms']


def read_strings(path):
    """Read a CSV with every value as text, so values are written back exactly as they were."""
    return pd.read_csv(path, dtype=str, keep_default_na=False)


def write_csv(df, path):
    folder = os.path.dirname(path)
    os.makedirs(folder, exist_ok=True)
    df.to_csv(path, index=False, lineterminator='\n')


def to_text(value):
    """The value, or an empty string when it is missing."""
    if pd.isna(value):
        return ''
    return value


def whole_number_text(value):
    """A whole number like 1.0 as the text '1', or an empty string when it is missing."""
    if pd.isna(value):
        return ''
    return str(int(value))


def check_unique_keys(df):
    """Stop if any race, driver and lap appears more than once."""
    is_duplicate = df.duplicated(KEY, keep=False)
    if is_duplicate.any():
        examples = df.loc[is_duplicate, KEY].head().values.tolist()
        raise ValueError(f"Not one row per race/driver/lap: {examples}")


def combine(f1, missing):
    """f1.csv and the restored races, in f1.csv's order: season, round, driver, lap."""
    if list(missing.columns) != list(f1.columns):
        raise ValueError("The missing races don't have the same columns as f1.csv")

    df = pd.concat([f1, missing], ignore_index=True)
    check_unique_keys(df)

    # Sort on number versions of the columns, because the text "10" sorts before "9"
    sort_columns = ['year', 'round', 'driver_id', 'lap']
    numbers = df[sort_columns].astype(int)
    sorted_numbers = numbers.sort_values(sort_columns, kind='stable')
    df = df.loc[sorted_numbers.index]
    return df.reset_index(drop=True)


def lap_time_to_ms(text):
    """Turn a time like '1:30.031' into '90031'. f1.csv uses 0 when there is no time."""
    if text == '' or text == NA:
        return '0'
    minutes, seconds = text.split(':')
    milliseconds = int(minutes) * 60000 + float(seconds) * 1000
    return str(round(milliseconds))


def extract_missing(old_f1, qualifying, columns, old_races, races):
    """
    The restored races from the older f1.csv, shaped like f1.csv. The older file has no
    q1_ms, q2_ms, q3_ms (they come from kaggle qualifying.csv) or fp*_best_ms (set to 0.0,
    which is what f1.csv has when there is no time).
    """
    race_columns = ['race_id', 'year', 'round', 'race_name']
    old_names = old_races[old_races['race_id'].isin(MISSING_RACE_IDS)][race_columns].reset_index(drop=True)
    new_names = races[races['race_id'].isin(MISSING_RACE_IDS)][race_columns].reset_index(drop=True)
    if len(old_names) != len(MISSING_RACE_IDS) or not old_names.equals(new_names):
        raise ValueError("The restored races differ between the two races.csv files")

    missing_ids = [str(race_id) for race_id in MISSING_RACE_IDS]
    rows = old_f1[old_f1['race_id'].isin(missing_ids)]
    if len(rows) == 0:
        raise ValueError("None of the restored races are in the older f1.csv")

    qualifying = qualifying[['race_id', 'driver_id'] + list(QUALIFYING_COLUMNS)]
    qualifying = qualifying.rename(columns=QUALIFYING_COLUMNS)
    rows = rows.merge(qualifying, on=['race_id', 'driver_id'], how='left', validate='m:1')
    for column in QUALIFYING_COLUMNS.values():
        rows[column] = rows[column].fillna('').map(lap_time_to_ms)

    for column in PRACTICE_COLUMNS:
        rows[column] = '0.0'
    return rows[columns].reset_index(drop=True)


def parse_track_status(status):
    """
    0/1 flags from FastF1 track status text. A lap can hold several codes, e.g. '671'.
    Codes: 2 yellow, 4 safety car, 5 red flag, 6 and 7 virtual safety car.
    """
    status = status.fillna('').astype(str)
    flags = pd.DataFrame()
    flags['is_safety_car'] = status.str.contains('4').astype(int)
    flags['is_vsc'] = status.str.contains('[67]').astype(int)
    flags['is_red_flag'] = status.str.contains('5').astype(int)
    flags['is_yellow'] = status.str.contains('2').astype(int)
    return flags


def lap_extras(laps, weather):
    """
    One row per lap from FastF1 laps and weather: driver_code, lap and the EXTRA_COLUMNS.
    The weather is the sample nearest in time to the end of the lap.
    """
    laps = laps.reset_index(drop=True)

    extras = pd.DataFrame()
    extras['driver_code'] = laps['Driver']
    extras['lap'] = laps['LapNumber'].astype(int)
    extras['stint'] = laps['Stint'].map(whole_number_text)
    extras['track_status'] = laps['TrackStatus'].fillna('').astype(str)
    extras = extras.join(parse_track_status(laps['TrackStatus']))
    extras['pit_in_lap'] = laps['PitInTime'].notna().astype(int)
    extras['pit_out_lap'] = laps['PitOutTime'].notna().astype(int)

    # merge_asof needs both sides sorted by time and no missing times
    lap_ends = laps[['Time']].dropna().sort_values('Time')
    weather_columns = ['Time'] + list(WEATHER_COLUMNS)
    weather_samples = weather[weather_columns].dropna(subset=['Time']).sort_values('Time')
    matched = pd.merge_asof(lap_ends.reset_index(), weather_samples, on='Time', direction='nearest')
    matched = matched.set_index('index')
    for fastf1_name, name in WEATHER_COLUMNS.items():
        # Rainfall is True/False in FastF1, so make everything a number
        extras[name] = matched[fastf1_name].astype(float)
    return extras


def add_extras(df, extras):
    """
    Add the EXTRA_COLUMNS and has_fastf1 to df. extras has race_id, driver_code, lap and the
    EXTRA_COLUMNS for the races that loaded. Every other row gets empty values and has_fastf1 = 0.
    """
    lookup = extras[['race_id', 'driver_code', 'lap'] + EXTRA_COLUMNS].copy()
    lookup['lap'] = lookup['lap'].astype(int).astype(str)
    lookup['race_id'] = lookup['race_id'].astype(str)
    lookup['has_fastf1'] = 1

    result = df.merge(lookup, on=['race_id', 'driver_code', 'lap'], how='left', validate='m:1')
    result['has_fastf1'] = result['has_fastf1'].fillna(0).astype(int)

    for column in FLAG_COLUMNS + PIT_COLUMNS:
        result[column] = result[column].map(whole_number_text)
    for column in ['stint', 'track_status'] + WEATHER_NAMES:
        result[column] = result[column].map(to_text)
    return result


def check_driver_codes(race_rows):
    """Stop if two drivers in the race share a driver_code, since laps are matched by code."""
    drivers = race_rows.drop_duplicates('driver_id')
    has_shared_code = drivers['driver_code'].duplicated().any()
    has_missing_code = (drivers['driver_code'] == NA).any()
    if has_shared_code or has_missing_code:
        race_id = race_rows['race_id'].iloc[0]
        raise ValueError(f"driver_code is not unique in race {race_id}")


def load_fastf1(year, round_number, expected_date):
    """The FastF1 laps and weather for a race. Fails if FastF1's race is not on the expected date."""
    import fastf1
    from paths import FASTF1_CACHE_DIR

    os.makedirs(FASTF1_CACHE_DIR, exist_ok=True)
    fastf1.Cache.enable_cache(str(FASTF1_CACHE_DIR))
    fastf1.set_log_level('WARNING')

    session = fastf1.get_session(year, round_number, 'R')
    session.load(laps=True, telemetry=False, weather=True, messages=False)

    # A wrong round number would silently load a different race
    session_day = pd.Timestamp(session.date).normalize()
    days_apart = abs((session_day - pd.Timestamp(expected_date)).days)
    if days_apart > 2:
        raise ValueError(f"FastF1 round {round_number} is on {session.date}, expected {expected_date}")
    if len(session.laps) == 0:
        raise ValueError("FastF1 has no laps")
    return session.laps, session.weather_data


def extras_path(race):
    """Where the extra columns for a race are cached."""
    year = int(race['year'])
    round_number = int(race['round'])
    return os.path.join(EXTRA_DIR, f"{year}_{round_number}.csv")


def race_extras(race, race_rows):
    """The extra columns for one race, and whether they came from the cache."""
    path = extras_path(race)
    if os.path.exists(path):
        extras = read_strings(path)
        extras = extras.replace('', pd.NA)
        return extras, True

    check_driver_codes(race_rows)
    laps, weather = load_fastf1(int(race['year']), int(race['round']), race['date'])
    extras = lap_extras(laps, weather)
    write_csv(extras, path)
    return extras, False


def build(f1, missing, races, race_ids=None):
    """
    The full dataset, and a list of (race, error) for the races FastF1 failed on.
    race_ids limits the FastF1 step to those races.
    """
    df = combine(f1, missing)

    races_in_data = df['race_id'].astype(int).unique()
    wanted = races[(races['year'] >= FIRST_FASTF1_YEAR) & races['race_id'].isin(races_in_data)]
    if race_ids:
        wanted = wanted[wanted['race_id'].isin(race_ids)]
    wanted = wanted.sort_values(['year', 'round']).to_dict('records')

    # Without a login every race would fail after a minute, so stop now
    not_cached = [race for race in wanted if not os.path.exists(extras_path(race))]
    has_login = os.environ.get('F1_USERNAME') and os.environ.get('F1_PASSWORD')
    if not_cached and not has_login:
        sys.exit("F1_USERNAME and F1_PASSWORD are not set: add them to backend/.env (see .env-example); FastF1 needs them.")

    loaded = []
    failed = []
    for race in wanted:
        race_id = str(race['race_id'])
        label = f"{race_id} {race['year']} {race['race_name']}"
        start = time.time()
        try:
            extras, was_cached = race_extras(race, df[df['race_id'] == race_id])
            extras['race_id'] = race_id
            loaded.append(extras)
            if was_cached:
                print(f"{label}: cached", flush=True)
            else:
                seconds = round(time.time() - start)
                print(f"{label}: loaded in {seconds}s", flush=True)
        except Exception as error:
            failed.append((label, repr(error)))
            print(f"{label}: FAILED {error!r}", flush=True)

    if loaded:
        all_extras = pd.concat(loaded, ignore_index=True)
    else:
        all_extras = pd.DataFrame(columns=['race_id', 'driver_code', 'lap'] + EXTRA_COLUMNS)

    result = add_extras(df, all_extras)
    check_unique_keys(result)
    return result, failed


def extract_missing_races(path):
    """One time: write the restored races from backend/data to path."""
    f1_columns = list(pd.read_csv(F1_PATH, nrows=0).columns)
    new_kaggle = os.path.join(DATA, 'kaggle')
    old_kaggle = os.path.join(ROOT, 'backend', 'data', 'kaggle')

    rows = extract_missing(
        read_strings(OLD_F1_PATH),
        read_strings(os.path.join(new_kaggle, 'qualifying.csv')),
        f1_columns,
        pd.read_csv(os.path.join(old_kaggle, 'races.csv')),
        pd.read_csv(os.path.join(new_kaggle, 'races.csv')),
    )
    write_csv(rows, path)
    print(f"Wrote {len(rows)} rows to {path}")


def main():
    parser = argparse.ArgumentParser(description="Build data/laps_v1.csv from data/f1.csv and FastF1.")
    parser.add_argument('--races', type=int, nargs='+', help="only fetch these race ids from FastF1")
    parser.add_argument('--out', help="output file (default: data/laps_v1.csv)")
    parser.add_argument('--extract-missing', action='store_true', help="write data/f1_missing_races.csv and stop")
    args = parser.parse_args()

    if args.extract_missing:
        extract_missing_races(args.out or MISSING_PATH)
        return

    out_path = args.out or OUT_PATH
    races = pd.read_csv(os.path.join(DATA, 'kaggle', 'races.csv'))
    dataset, failed = build(read_strings(F1_PATH), read_strings(MISSING_PATH), races, args.races)
    write_csv(dataset, out_path)

    print(f"Wrote {len(dataset)} rows to {out_path}")
    print(f"{len(failed)} races failed:")
    for label, error in failed:
        print(f"  {label}: {error}")


if __name__ == '__main__':
    main()
