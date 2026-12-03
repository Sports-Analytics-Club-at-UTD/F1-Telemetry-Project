"""
Build data/quali_telemetry.csv: for every race from 2018 on, each driver's fastest qualifying lap
cut into BIN_COUNT equal stretches of lap distance, with the mean speed, mean throttle and share
of the time on the brake in each stretch. One row per race and driver (#20).

    python build_quali_telemetry.py [year ...]

FastF1 needs F1_USERNAME and F1_PASSWORD in backend/.env. Loading telemetry takes hours for all
seasons, so each race is cached under data/.fastf1-cache/quali_telemetry and a stopped run
carries on where it left off.
"""

import os
import sys
import time

import numpy as np
import pandas as pd
from fastf1.exceptions import RateLimitExceededError

from build_lap_dataset import DATA, FIRST_FASTF1_YEAR, check_driver_codes, read_strings, write_csv

OUT_PATH = os.path.join(DATA, 'quali_telemetry.csv')
CACHE_DIR = os.path.join(DATA, '.fastf1-cache', 'quali_telemetry')
LAPS_PATH = os.path.join(DATA, 'laps_v1.csv')

BIN_COUNT = 50
# FastF1 allows 500 API calls an hour, about 55 qualifying sessions with telemetry
RATE_LIMIT_WAIT_S = 600
CHANNELS = ['speed', 'throttle', 'brake']


def bin_columns(channel):
    """The column names for one channel: speed_00 ... speed_49."""
    columns = []
    for number in range(BIN_COUNT):
        columns.append(channel + '_' + str(number).zfill(2))
    return columns


def trace_columns():
    columns = []
    for channel in CHANNELS:
        columns = columns + bin_columns(channel)
    return columns


def bin_lap(car_data):
    """
    One lap's FastF1 car data (with a Distance column) as a dict of binned values.
    Distance is scaled to 0-1 so every circuit has the same bins. Returns None for a lap
    too short to fill the bins.
    """
    car_data = car_data.dropna(subset=['Distance', 'Speed', 'Throttle', 'Brake'])
    if len(car_data) < BIN_COUNT:
        return None

    distance = car_data['Distance'] - car_data['Distance'].min()
    bins = np.floor(distance / distance.max() * BIN_COUNT).clip(0, BIN_COUNT - 1).astype(int)

    values = pd.DataFrame()
    values['speed'] = car_data['Speed'].astype(float)
    # throttle above 100 is a sensor glitch FastF1 passes through
    values['throttle'] = car_data['Throttle'].astype(float).clip(0, 100)
    values['brake'] = car_data['Brake'].astype(float)
    values['bin'] = bins.to_numpy()
    means = values.groupby('bin').mean().reindex(range(BIN_COUNT))
    # a bin with no samples gets the line between its neighbours
    means = means.interpolate(limit_direction='both')

    row = {}
    for channel in CHANNELS:
        columns = bin_columns(channel)
        for number in range(BIN_COUNT):
            row[columns[number]] = means[channel].iloc[number]
    return row


def relative_to_field(table, columns):
    """
    Each value minus the median of every driver in the same race, so the traces show how a
    driver differs from the field instead of the shape of the circuit.
    """
    medians = table.groupby('race_id')[columns].transform('median')
    result = table.copy()
    result[columns] = table[columns] - medians
    return result


def load_qualifying(year, round_number, race_date):
    """The FastF1 qualifying session. Fails if FastF1's event is not on the expected race date."""
    import fastf1
    from paths import FASTF1_CACHE_DIR

    os.makedirs(FASTF1_CACHE_DIR, exist_ok=True)
    fastf1.Cache.enable_cache(str(FASTF1_CACHE_DIR))
    fastf1.set_log_level('WARNING')

    session = fastf1.get_session(year, round_number, 'Q')
    # A wrong round number would silently load a different weekend; qualifying can be on Friday,
    # so check the event's race day
    event_day = pd.Timestamp(session.event['EventDate']).normalize()
    days_apart = abs((event_day - pd.Timestamp(race_date)).days)
    if days_apart > 2:
        raise ValueError(f"FastF1 round {round_number} is on {event_day.date()}, expected {race_date}")

    session.load(laps=True, telemetry=True, weather=False, messages=False)
    if len(session.laps) == 0:
        raise ValueError("FastF1 has no qualifying laps")
    return session


def race_traces(session):
    """One row per driver: driver_code and the binned trace of their fastest qualifying lap."""
    rows = []
    for driver_code in session.laps['Driver'].unique():
        fastest = session.laps.pick_drivers(driver_code).pick_fastest()
        if fastest is None or pd.isna(fastest['LapTime']):
            continue
        try:
            car_data = fastest.get_car_data().add_distance()
        except Exception as error:
            print(f"  {driver_code}: no car data ({error!r})", flush=True)
            continue
        row = bin_lap(car_data)
        if row is None:
            continue
        row['driver_code'] = driver_code
        rows.append(row)
    return pd.DataFrame(rows, columns=['driver_code'] + trace_columns())


def cache_path(race):
    return os.path.join(CACHE_DIR, f"{int(race['year'])}_{int(race['round'])}.csv")


def wanted_races(years):
    """The races in laps_v1.csv from 2018 on (or only in the given years), oldest first."""
    races = pd.read_csv(os.path.join(DATA, 'kaggle', 'races.csv'))
    race_ids = pd.read_csv(LAPS_PATH, usecols=['race_id'])['race_id'].unique()
    races = races[(races['year'] >= FIRST_FASTF1_YEAR) & races['race_id'].isin(race_ids)]
    if years:
        races = races[races['year'].isin(years)]
    return races.sort_values(['year', 'round']).to_dict('records')


def build(years):
    """The traces for every wanted race, and a list of (race, error) for the races that failed."""
    races = wanted_races(years)
    drivers = read_strings(LAPS_PATH)[['race_id', 'driver_id', 'driver_code']].drop_duplicates()

    not_cached = [race for race in races if not os.path.exists(cache_path(race))]
    has_login = os.environ.get('F1_USERNAME') and os.environ.get('F1_PASSWORD')
    if not_cached and not has_login:
        sys.exit("F1_USERNAME and F1_PASSWORD are not set: add them to backend/.env (see .env-example); FastF1 needs them.")

    loaded = []
    failed = []
    for race in races:
        race_id = str(race['race_id'])
        label = f"{race_id} {race['year']} {race['race_name']}"
        start = time.time()
        path = cache_path(race)
        try:
            if os.path.exists(path):
                traces = pd.read_csv(path)
            else:
                check_driver_codes(drivers[drivers['race_id'] == race_id])
                traces = None
                while traces is None:
                    try:
                        session = load_qualifying(int(race['year']), int(race['round']), race['date'])
                        traces = race_traces(session)
                    except RateLimitExceededError:
                        print(f"{label}: FastF1 rate limit, waiting {RATE_LIMIT_WAIT_S}s", flush=True)
                        time.sleep(RATE_LIMIT_WAIT_S)
                write_csv(traces, path)
                print(f"{label}: {len(traces)} drivers in {round(time.time() - start)}s", flush=True)
            traces['race_id'] = int(race_id)
            traces['year'] = int(race['year'])
            traces['round'] = int(race['round'])
            loaded.append(traces)
        except Exception as error:
            failed.append((label, repr(error)))
            print(f"{label}: FAILED {error!r}", flush=True)

    if not loaded:
        return pd.DataFrame(columns=['race_id', 'year', 'round', 'driver_id', 'driver_code'] + trace_columns()), failed
    table = pd.concat(loaded, ignore_index=True)

    # driver_id is what the model rows are keyed on; older races have blank, repeated codes
    drivers = drivers[drivers['race_id'].isin(table['race_id'].astype(str))].copy()
    drivers['race_id'] = drivers['race_id'].astype(int)
    drivers['driver_id'] = drivers['driver_id'].astype(int)
    table = table.merge(drivers, on=['race_id', 'driver_code'], how='inner', validate='1:1')
    return table[['race_id', 'year', 'round', 'driver_id', 'driver_code'] + trace_columns()], failed


def main():
    years = []
    for text in sys.argv[1:]:
        years.append(int(text))

    table, failed = build(years)
    write_csv(table, OUT_PATH)
    print(f"Wrote {len(table)} drivers from {table['race_id'].nunique()} races to {OUT_PATH}")
    print(f"{len(failed)} races failed:")
    for label, error in failed:
        print(f"  {label}: {error}")


if __name__ == '__main__':
    main()
