"""
Full-race simulation for models that use the lap features from legacy_features.py.

Each lap is predicted from the model's own predictions for the earlier laps
(not the real lap times), the same way the app simulates a race. Errors can
therefore build up over a race, which the lap-level scores in evaluation.py hide.

The race inputs are real: grid, qualifying, weather, and the real tyre compound,
tyre age and pit laps of that race. Only the lap times are predicted.
"""

import numpy as np

# The within-race lag features that build_lag_features() in legacy_features.py
# computes from earlier laps. These are the ones the simulation rebuilds.
WITHIN_RACE_LAGS = [
    'prev_lap_time', 'prev2_lap_time', 'prev3_lap_time',
    'rolling3_avg_lap', 'lap_time_delta', 'best_lap_so_far', 'gap_to_best_lap',
]

RACE_KEY = ['year', 'round', 'driver_id']


def race_key(row):
    """(year, round, driver_id) as whole numbers, so it matches keys built from other tables."""
    return (int(row['year']), int(row['round']), int(row['driver_id']))


def lag_features_from_history(history, real_row):
    """
    Rebuild the within-race lag features for one lap.

    history:  this driver's earlier lap times in this race (ms), oldest first.
    real_row: the real feature row for this lap. When a feature cannot be computed
              yet (for example prev2_lap_time on the second lap), the real row's value
              is kept, which is the training median the pipeline filled in.

    The rules match build_lag_features(): every feature is computed from earlier
    laps only, and is left for the median fill when there are not enough laps.
    """
    lags = {}
    for column in WITHIN_RACE_LAGS:
        lags[column] = real_row[column]

    number_of_laps = len(history)

    if number_of_laps >= 1:
        last_three = history[-3:]
        lags['prev_lap_time'] = history[-1]
        lags['rolling3_avg_lap'] = sum(last_three) / len(last_three)
        lags['best_lap_so_far'] = min(history)
        lags['gap_to_best_lap'] = history[-1] - min(history)

    if number_of_laps >= 2:
        lags['prev2_lap_time'] = history[-2]
        lags['lap_time_delta'] = history[-1] - history[-2]

    if number_of_laps >= 3:
        lags['prev3_lap_time'] = history[-3]

    return lags


def sort_and_number_laps(rows):
    """
    Sort by driver and lap, and number each driver's rows 0, 1, 2, ... within a race.
    Training's lag features count rows, not lap numbers, so a lap the pipeline
    dropped (red flag, very slow lap) is skipped the same way here.
    """
    rows = rows.sort_values(RACE_KEY + ['lap']).reset_index(drop=True)
    rows['lap_index'] = rows.groupby(RACE_KEY).cumcount()
    return rows


def check_lag_features(rows):
    """
    Self-check: rebuild the lag features from the REAL lap times and compare them
    with the ones the pipeline built. If they differ, the simulation would feed the
    model features it was never trained on.
    """
    rows = sort_and_number_laps(rows)
    real_history = {}
    mismatches = 0

    for row_number in range(len(rows)):
        row = rows.iloc[row_number]
        key = race_key(row)
        if key not in real_history:
            real_history[key] = []

        rebuilt = lag_features_from_history(real_history[key], row)
        for column in WITHIN_RACE_LAGS:
            if not np.isclose(rebuilt[column], row[column]):
                mismatches = mismatches + 1

        real_history[key].append(row['lap_time_ms'])

    assert mismatches == 0, str(mismatches) + " lag values differ from the pipeline"
    print("Lag feature check passed on " + str(len(rows)) + " laps")


def simulate_races(rows, feature_cols, predict_laps, first_lap_predictions):
    """
    Simulate every race in rows, all races at once, one lap at a time.

    rows:                  feature rows from build_features() for the races to simulate.
    feature_cols:          the model's feature columns.
    predict_laps:          function that takes a table of feature rows and returns lap times (ms).
    first_lap_predictions: dictionary (year, round, driver_id) -> lap 1 time (ms) from a
                           lap 1 model. Drivers missing from it get predict_laps on lap 1 too.

    Returns rows sorted by driver and lap, with a 'predicted_ms' column added.
    """
    rows = sort_and_number_laps(rows)
    rows['predicted_ms'] = np.nan

    predicted_history = {}
    # driver_circuit_avg_laptime includes this race's real earlier laps from lap 2 on
    # (it is an expanding mean over every lap at the circuit), so it is frozen at its
    # value on the driver's first row: previous visits only.
    frozen_circuit_average = {}
    drivers_without_lap1_model = 0

    last_lap_index = rows['lap_index'].max()
    for lap_index in range(last_lap_index + 1):
        batch_rows = rows[rows['lap_index'] == lap_index]
        batch_features = batch_rows[feature_cols].copy()

        keys = []
        for row_label in batch_rows.index:
            row = batch_rows.loc[row_label]
            key = race_key(row)
            keys.append(key)

            if key not in predicted_history:
                predicted_history[key] = []
                frozen_circuit_average[key] = row['driver_circuit_avg_laptime']

            lags = lag_features_from_history(predicted_history[key], row)
            for column in WITHIN_RACE_LAGS:
                batch_features.at[row_label, column] = lags[column]
            batch_features.at[row_label, 'driver_circuit_avg_laptime'] = frozen_circuit_average[key]

        predictions = predict_laps(batch_features)

        for position in range(len(keys)):
            key = keys[position]
            row_label = batch_rows.index[position]
            predicted_ms = float(predictions[position])

            # The first row of each race gets the lap 1 model's prediction when it has one.
            if lap_index == 0:
                is_lap_one = batch_rows.loc[row_label, 'lap'] == 1
                if is_lap_one and key in first_lap_predictions:
                    predicted_ms = first_lap_predictions[key]
                else:
                    drivers_without_lap1_model = drivers_without_lap1_model + 1

            rows.at[row_label, 'predicted_ms'] = predicted_ms
            predicted_history[key].append(predicted_ms)

    print("Simulated " + str(len(predicted_history)) + " driver races, " + str(len(rows)) + " laps")
    print("Drivers whose first lap came from the lap-level model instead: " + str(drivers_without_lap1_model))
    return rows


def race_time_errors(simulated, race_results):
    """
    Compare predicted and real total race time for drivers who finished on the lead lap.

    simulated:    output of simulate_races().
    race_results: one row per driver per race with year, round, driver_id,
                  driver_ref, position and status (from the raw f1.csv).

    Totals are summed over the same simulated laps, so a lap the pipeline dropped is
    left out of both. Lapped and retired drivers are left out: their status in the
    data is 'Retired' or 'Unknown' and they have no race time.
    Returns one row per finisher. error_s is positive when the prediction is too slow.
    """
    totals = simulated.groupby(RACE_KEY).agg(
        predicted_total_ms=('predicted_ms', 'sum'),
        real_total_ms=('lap_time_ms', 'sum'),
        laps_simulated=('lap', 'count'),
    ).reset_index()

    finishers = race_results[race_results['status'] == 'Finished']
    finishers = finishers[RACE_KEY + ['driver_ref', 'grid', 'qualifying_position', 'position']]

    table = totals.merge(finishers, on=RACE_KEY, how='inner')
    table['error_s'] = (table['predicted_total_ms'] - table['real_total_ms']) / 1000
    table['abs_error_s'] = table['error_s'].abs()
    table = table.sort_values(['year', 'round', 'position']).reset_index(drop=True)
    return table


def summarize_race_time_errors(table, name=""):
    """Print the overall race-time error and return a per-race summary table."""
    print("  [" + name + "]")
    print("    Finishers compared:   " + str(len(table)) + " in " + str(table['round'].nunique()) + " races")
    print("    Race time MAE:        " + str(round(table['abs_error_s'].mean(), 1)) + " s")
    print("    Mean signed error:    " + str(round(table['error_s'].mean(), 1)) + " s  (positive = predicted too slow)")
    print("    Median abs error:     " + str(round(table['abs_error_s'].median(), 1)) + " s")

    per_race = table.groupby(['year', 'round']).agg(
        finishers=('driver_id', 'count'),
        mae_s=('abs_error_s', 'mean'),
        mean_error_s=('error_s', 'mean'),
    ).reset_index()

    metrics = {}
    metrics["race_time_mae_s"] = table['abs_error_s'].mean()
    metrics["race_time_mean_error_s"] = table['error_s'].mean()
    metrics["race_time_median_abs_error_s"] = table['abs_error_s'].median()
    return metrics, per_race
