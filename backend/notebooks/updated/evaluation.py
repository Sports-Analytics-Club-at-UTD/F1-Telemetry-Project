"""
Shared split and metrics for model evaluation. Every model is scored with these, so
results are comparable. evaluate() and error_analysis() come from
notebooks/legacy/TrackSense_Training_2.ipynb (training cell).
"""

import numpy as np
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
