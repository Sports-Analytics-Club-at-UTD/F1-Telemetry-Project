"""
Shared split and metrics for model evaluation. Every model is scored with these, so
results are comparable. evaluate() and error_analysis() come from
notebooks/legacy/TrackSense_Training_2.ipynb (training cell).
"""

import datetime
import os

import numpy as np
import pandas as pd
from scipy.stats import spearmanr
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# Train on past seasons, tune on the next season, test on the most recent full season.
# 2026 is reported on its own: the regulations changed, so it measures drift, not skill.
TRAIN_END_YEAR = 2023
VAL_YEAR = 2024
TEST_YEAR = 2025
REGS_YEAR = 2026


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


def error_analysis(y_pred, y_test, df_test):
    """
    Break down errors by lap type to understand where the model struggles most.
    The legacy version took a model; this one takes predictions so any model plugs in.
    df_test needs the columns year, round, lap, compound, tyre_life and the is_* lap flags.
    Returns a dictionary: lap type -> mean absolute error in milliseconds.
    """
    print("")
    print("Error analysis by lap type")

    df_err = df_test.copy()
    df_err['pred'] = np.asarray(y_pred)
    df_err['abs_error'] = np.abs(np.asarray(y_test) - np.asarray(y_pred))

    is_normal_lap = (df_err['is_lap1'] == 0) & (df_err['is_pit_lap'] == 0) & (df_err['is_outlap'] == 0)

    lap_types = {}
    lap_types['Normal laps'] = is_normal_lap
    lap_types['Lap 1'] = df_err['is_lap1'] == 1
    lap_types['Pit laps'] = df_err['is_pit_lap'] == 1
    lap_types['Out laps'] = df_err['is_outlap'] == 1
    lap_types['In laps'] = df_err['is_inlap'] == 1

    mae_by_lap_type = {}
    for lap_type in lap_types:
        laps = df_err[lap_types[lap_type]]
        if len(laps) == 0:
            continue
        mae = laps['abs_error'].mean()
        mae_by_lap_type[lap_type] = mae
        print("  " + lap_type + ": " + str(len(laps)) + " laps, MAE " + str(round(mae / 1000, 3)) + " s")

    print("")
    print("10 worst predicted laps")
    columns_to_show = ['year', 'round', 'lap', 'is_lap1', 'is_pit_lap', 'is_outlap',
                       'compound', 'tyre_life', 'pred', 'abs_error']
    worst_laps = df_err.sort_values('abs_error', ascending=False).head(10)
    print(worst_laps[columns_to_show].to_string(index=False))

    return mae_by_lap_type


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
