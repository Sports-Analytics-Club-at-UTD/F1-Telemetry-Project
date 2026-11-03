"""
Shared split and metrics for model evaluation. Every model is scored with these, so
results are comparable. evaluate() comes from
notebooks/legacy/TrackSense_Training_2.ipynb (training cell).
"""

import datetime
import os

import numpy as np
import pandas as pd
from scipy.stats import spearmanr
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

from race_simulation import (
    RACE_KEY,
    WITHIN_RACE_LAGS,
    race_time_errors,
    simulate_races,
    summarize_race_time_errors,
)

# Train on past seasons, tune on the next season, test on the most recent full season.
# 2026 is reported on its own: the regulations changed, so it measures drift, not skill.
TRAIN_END_YEAR = 2023
VAL_YEAR = 2024
TEST_YEAR = 2025
REGS_YEAR = 2026

# Real data from inside the race. A model that predicts the whole race at once can't know
# these, so score_whole_race() removes them from what the model is given.
REAL_RACE_COLUMNS = WITHIN_RACE_LAGS + ['driver_circuit_avg_laptime', 'lap_time_ms']

# Names of the reference rows in model_results.csv, which new models are compared with.
GRID_BASELINE = 'grid order baseline'
LAST_SEASON_PACE = 'last season pace baseline (team average lap at the circuit)'
LEGACY_CHAIN = 'legacy chain (David lap 1 + Anirudh laps 2..n)'


def print_rows_per_year(name, part):
    first_year = part['year'].min()
    last_year = part['year'].max()
    print("  " + name + ": " + str(len(part)) + " rows, years " + str(first_year) + " to " + str(last_year))


def split(df):
    """
    Split by season, never randomly.
    Returns four tables: train, val, test and regs (2026).
    """
    train = df[df['year'] <= TRAIN_END_YEAR]
    val = df[df['year'] == VAL_YEAR]
    test = df[df['year'] == TEST_YEAR]
    regs = df[df['year'] == REGS_YEAR]

    print_rows_per_year("train", train)
    print_rows_per_year("val", val)
    print_rows_per_year("test", test)
    print_rows_per_year("regs", regs)

    return train, val, test, regs


def evaluate(y_true, y_pred, name=""):
    """
    Score predicted lap times against real ones (both in milliseconds).
    Returns a dictionary of metrics so results can be put in a table.
    """
    mae = mean_absolute_error(y_true, y_pred)
    rmse = np.sqrt(mean_squared_error(y_true, y_pred))
    r2 = r2_score(y_true, y_pred)
    mape = np.mean(np.abs((y_true - y_pred) / y_true)) * 100

    # Rank correlation over laps (not finishing order, which is a race-level metric)
    spearman_result = spearmanr(y_true, y_pred)
    spearman = spearman_result.statistic

    print("  [" + name + "]")
    print("    MAE:      " + str(round(mae / 1000, 3)) + " s")
    print("    RMSE:     " + str(round(rmse / 1000, 3)) + " s")
    print("    R2:       " + str(round(r2, 4)))
    print("    MAPE:     " + str(round(mape, 3)) + " %")
    print("    Spearman: " + str(round(spearman, 4)))

    metrics = {}
    metrics["mae"] = mae
    metrics["rmse"] = rmse
    metrics["r2"] = r2
    metrics["mape"] = mape
    metrics["spearman"] = spearman
    return metrics


def race_order_metrics(table, score_column, name=""):
    """
    How well a model gets the finishing order right, race by race.

    table:        one row per finisher with year, round, driver_id, position (real
                  finishing position) and score_column. race_time_errors() makes this table.
    score_column: the column to order drivers by, lowest first. For a lap-time model
                  this is the predicted total race time; for the grid baseline it is 'grid'.

    Returns a dictionary with:
      order_spearman:  rank correlation between predicted and real order, averaged over races
                       (1 = perfect order, 0 = no relation)
      winner_hit_rate: share of races where the predicted winner really won
      podium_hit_rate: share of the real top 3 that the predicted top 3 contains, averaged over races
    """
    spearman_per_race = []
    winner_hits = 0
    podium_hit_per_race = []

    races = table[['year', 'round']].drop_duplicates()
    for race_number in range(len(races)):
        year = races.iloc[race_number]['year']
        round_number = races.iloc[race_number]['round']
        race = table[(table['year'] == year) & (table['round'] == round_number)]

        predicted_order = list(race.sort_values(score_column)['driver_id'])
        real_order = list(race.sort_values('position')['driver_id'])

        if len(race) >= 2:
            spearman_per_race.append(spearmanr(race[score_column], race['position']).statistic)

        if predicted_order[0] == real_order[0]:
            winner_hits = winner_hits + 1

        podium_size = min(3, len(race))
        drivers_on_both_podiums = 0
        for driver_id in predicted_order[:podium_size]:
            if driver_id in real_order[:podium_size]:
                drivers_on_both_podiums = drivers_on_both_podiums + 1
        podium_hit_per_race.append(drivers_on_both_podiums / podium_size)

    metrics = {}
    metrics["order_spearman"] = float(np.mean(spearman_per_race))
    metrics["winner_hit_rate"] = winner_hits / len(races)
    metrics["podium_hit_rate"] = float(np.mean(podium_hit_per_race))

    print("  [" + name + "]")
    print("    Races:            " + str(len(races)))
    print("    Order Spearman:   " + str(round(metrics["order_spearman"], 3)))
    print("    Winner hit rate:  " + str(round(metrics["winner_hit_rate"], 3)))
    print("    Podium hit rate:  " + str(round(metrics["podium_hit_rate"], 3)))
    return metrics


def save_results(rows, path):
    """
    Add result rows to the shared results CSV, one row per model per season.
    Each row is a dictionary that needs at least 'model' and 'season'.
    The date is added. Re-running a model replaces its old row for that season
    instead of adding a duplicate.
    Returns the whole results table.
    """
    today = datetime.date.today().isoformat()

    new_rows = pd.DataFrame(rows)
    new_rows['date'] = today

    if os.path.exists(path):
        old_rows = pd.read_csv(path)
        new_keys = new_rows['model'] + '|' + new_rows['season'].astype(str)
        old_keys = old_rows['model'] + '|' + old_rows['season'].astype(str)
        same_run = old_keys.isin(new_keys)
        old_rows = old_rows[~same_run]
        all_rows = pd.concat([old_rows, new_rows], ignore_index=True)
    else:
        all_rows = new_rows

    all_rows.to_csv(path, index=False)
    print("Saved " + str(len(new_rows)) + " rows to " + path + " (" + str(len(all_rows)) + " rows in total)")
    return all_rows


def mae_after_lap1_s(rows, predictions):
    """Lap time error in seconds on every lap after lap 1."""
    not_lap1 = (rows['is_lap1'] == 0).values
    errors = np.abs(predictions[not_lap1] - rows['lap_time_ms'].values[not_lap1])
    return errors.mean() / 1000


def lap1_mae_s(rows, predictions):
    """Lap time error in seconds on lap 1."""
    is_lap1 = (rows['is_lap1'] == 1).values
    errors = np.abs(predictions[is_lap1] - rows['lap_time_ms'].values[is_lap1])
    return errors.mean() / 1000


def results_row(model, season, race_errors, order_metrics):
    """Start a results row for save_results() from the race-level scores."""
    row = {}
    row['model'] = model
    row['season'] = season
    row['races'] = race_errors['round'].nunique()
    row['finishers'] = len(race_errors)
    for name in order_metrics:
        row[name] = order_metrics[name]
    return row


def race_level_row(name, season, simulated, race_results):
    """Score one simulated season on race time and finishing order."""
    errors = race_time_errors(simulated, race_results)
    race_metrics, per_race = summarize_race_time_errors(errors, name + ", " + str(season) + " races")
    order = race_order_metrics(errors, 'predicted_total_ms', name + ", " + str(season) + " order")

    row = results_row(name, season, errors, order)
    row['race_time_mae_s'] = race_metrics['race_time_mae_s']
    row['race_time_mean_error_s'] = race_metrics['race_time_mean_error_s']
    return row


def score_model(name, predict_laps, seasons, feature_cols, race_results, results_path, lap1_by_season=None):
    """
    Score a model that predicts one lap at a time from its own earlier predictions,
    the way the app simulates a race, and save its rows to the results CSV.

    predict_laps:   function that takes a table of feature rows and returns lap times (ms).
    seasons:        dictionary season -> feature rows, for example {2025: test, 2026: regs}.
    feature_cols:   the columns from build_features(). For a model on only some of them,
                    pass a predict_laps that selects its own columns.
    race_results:   one row per driver per race, see race_time_errors().
    results_path:   the results CSV.
    lap1_by_season: dictionary season -> first_lap_predictions for simulate_races(), for a
                    separate lap 1 model. Leave it out when the model predicts lap 1 itself.

    Returns the whole results table.
    """
    if lap1_by_season is None:
        lap1_by_season = {}

    rows = []
    for season in seasons:
        laps = seasons[season]
        simulated = simulate_races(laps, feature_cols, predict_laps, lap1_by_season.get(season, {}))
        predicted = np.asarray(predict_laps(laps[feature_cols]), dtype=float)

        row = race_level_row(name, season, simulated, race_results)
        row['lap_mae_s'] = mae_after_lap1_s(laps, predicted)
        if season not in lap1_by_season:
            row['lap1_mae_s'] = lap1_mae_s(laps, predicted)
        rows.append(row)

    return save_results(rows, results_path)


def score_whole_race(name, predict_race, seasons, race_results, results_path):
    """
    Score a model that predicts the whole race at once, and save its rows to the results CSV.

    predict_race gets the season's lap rows without REAL_RACE_COLUMNS and returns one lap
    time (ms) per row, in the same order. A model that asks for one of those columns
    fails with a KeyError instead of scoring well on laps it should not have seen.
    The other arguments are the same as for score_model().

    Returns the whole results table.
    """
    rows = []
    for season in seasons:
        laps = seasons[season]
        predicted = np.asarray(predict_race(laps.drop(columns=REAL_RACE_COLUMNS)), dtype=float)
        assert len(predicted) == len(laps), "predict_race must return one lap time per row"
        assert not np.isnan(predicted).any(), "predict_race returned NaN"

        simulated = laps.copy()
        simulated['predicted_ms'] = predicted

        row = race_level_row(name, season, simulated, race_results)
        row['lap_mae_s'] = mae_after_lap1_s(laps, predicted)
        row['lap1_mae_s'] = lap1_mae_s(laps, predicted)
        rows.append(row)

    return save_results(rows, results_path)


def pre_race_columns(feature_cols):
    """The feature columns a model that predicts the whole race at once can use."""
    return [column for column in feature_cols if column not in REAL_RACE_COLUMNS]


def one_row_per_driver(rows):
    """Each driver's first row of each race, for a model that predicts one total per driver."""
    return rows.sort_values(RACE_KEY + ['lap']).drop_duplicates(RACE_KEY)


def finisher_totals(rows, race_results):
    """
    Total race time ('total_ms') per driver per race, to train a total-per-driver model.
    Lead-lap finishers only: a retired driver's total is only part of a race.
    """
    totals = rows.groupby(RACE_KEY, as_index=False)['lap_time_ms'].sum()
    totals = totals.rename(columns={'lap_time_ms': 'total_ms'})
    finishers = race_results[race_results['status'] == 'Finished'][RACE_KEY]
    return totals.merge(finishers, on=RACE_KEY, how='inner')


def spread_total(laps, drivers, predicted_totals):
    """
    Turn one predicted total per row of drivers into one lap time per row of laps, so a
    total-per-driver model can be scored with score_whole_race().
    """
    predicted = drivers[RACE_KEY].copy()
    predicted['predicted_total_ms'] = predicted_totals
    rows = laps[RACE_KEY].merge(predicted, on=RACE_KEY, how='left')
    laps_per_driver = rows.groupby(RACE_KEY)['predicted_total_ms'].transform('size')
    return rows['predicted_total_ms'].values / laps_per_driver.values
