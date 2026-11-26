"""
Score a new model and compare it with the models already in model_results.csv.

From a notebook in this folder:

    from score_new_model import load_data, evaluate_new_model

    data = load_data()
    my_model.fit(data.train[data.pre_race_cols], data.train[data.target])
    evaluate_new_model('my model v1', my_model, 'whole_race')

From the command line, with a saved model (.json from XGBoost, or .pkl / .joblib):

    python score_new_model.py my_model.json "my model v1" --kind whole_race

model-eval.ipynb writes the baseline rows that new models are compared with.
"""

import argparse
import os
from types import SimpleNamespace

import joblib
import pandas as pd
import xgboost as xgb

from evaluation import (
    GRID_BASELINE,
    LAST_SEASON_PACE,
    LEGACY_CHAIN,
    REAL_RACE_COLUMNS,
    REGS_YEAR,
    TEST_YEAR,
    pre_race_columns,
    score_model,
    score_whole_race,
    split,
)
from legacy_features import build_features

HERE = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(HERE, '..', '..', '..', 'data', 'laps_v1.csv')
RESULTS_PATH = os.path.join(HERE, 'model_results.csv')

KINDS = ('lap_by_lap', 'whole_race')
REFERENCE_MODELS = (GRID_BASELINE, LAST_SEASON_PACE, LEGACY_CHAIN)
COMPARE_COLUMNS = [
    'model', 'race_time_mae_s', 'race_time_mean_error_s', 'order_spearman',
    'winner_hit_rate', 'podium_hit_rate', 'lap_mae_s', 'lap1_mae_s',
]

_loaded = {}


def load_data(data_path=DATA_PATH):
    """
    The features, the season split and the race results, built once per session.

    Returns an object with: df, train, val, test, regs, feature_cols, pre_race_cols
    (the columns a whole_race model may use), target and race_results.
    """
    if data_path not in _loaded:
        df, feature_cols, target = build_features(data_path)
        train, val, test, regs = split(df)
        raw = pd.read_csv(data_path, low_memory=False)
        _loaded[data_path] = SimpleNamespace(
            df=df, train=train, val=val, test=test, regs=regs,
            feature_cols=feature_cols, pre_race_cols=pre_race_columns(feature_cols), target=target,
            race_results=raw.drop_duplicates(['year', 'round', 'driver_id']),
        )
    return _loaded[data_path]


def predict_function(model, kind, feature_cols):
    """
    A function that takes feature rows and returns lap times (ms). A function is used as it is;
    a fitted model is given the columns it was trained on, after checking it is allowed them.
    """
    if not hasattr(model, 'predict'):
        if callable(model):
            return model
        raise TypeError("model must be a fitted model or a function that returns lap times (ms)")

    if not hasattr(model, 'feature_names_in_'):
        raise ValueError(
            "This model doesn't record its feature names (it was trained on an array, not a table). "
            "Pass a function that takes the feature rows and returns lap times (ms) instead."
        )
    columns = [str(column) for column in model.feature_names_in_]

    real_race = [column for column in columns if column in REAL_RACE_COLUMNS]
    if kind == 'whole_race' and real_race:
        raise ValueError(
            "A whole_race model can't use real data from the race it predicts: " + ", ".join(real_race)
            + ". Train it on data.pre_race_cols."
        )

    missing = [column for column in columns if column not in feature_cols]
    if missing:
        raise ValueError("The model was trained on columns the features don't have: " + ", ".join(missing))

    return lambda rows: model.predict(rows[columns])


def evaluate_new_model(name, model, kind, data=None, results_path=RESULTS_PATH, lap1_by_season=None):
    """
    Score a model on 2025 (the test season) and 2026, save its rows to the results CSV
    and compare it with the models already there.

    name:           the model's row name. Scoring the same name again replaces its rows.
    model:          a fitted model that records its feature names (XGBoost or scikit-learn
                    trained on a table), or a function that takes feature rows and returns
                    lap times (ms).
    kind:           'lap_by_lap' when each lap is predicted from the model's own earlier
                    predictions; 'whole_race' when every lap is predicted at once.
    data:           from load_data(). Loaded when left out.
    results_path:   the results CSV.
    lap1_by_season: lap 1 predictions from a separate lap 1 model, for 'lap_by_lap' only.
                    See score_model().

    Returns the 2025 comparison table.
    """
    if kind not in KINDS:
        raise ValueError("kind must be one of " + ", ".join(KINDS))
    if name in REFERENCE_MODELS:
        raise ValueError("'" + name + "' is a reference row in the results; pick another name")
    if lap1_by_season is not None and kind != 'lap_by_lap':
        raise ValueError("lap1_by_season only works with kind='lap_by_lap'")

    if data is None:
        data = load_data()
    predict = predict_function(model, kind, data.feature_cols)
    seasons = {TEST_YEAR: data.test, REGS_YEAR: data.regs}

    if kind == 'lap_by_lap':
        score_model(name, predict, seasons, data.feature_cols, data.race_results, results_path, lap1_by_season)
    else:
        score_whole_race(name, predict, seasons, data.race_results, results_path)

    return compare(name, results_path)


def compare(name, results_path=RESULTS_PATH, season=TEST_YEAR):
    """
    Print the season's results, best race time first, and whether the model beats the
    baselines: last season pace on race time, the grid order on finishing order.
    Returns the table.
    """
    table = pd.read_csv(results_path)
    table = table[table['season'] == season]
    columns = [column for column in COMPARE_COLUMNS if column in table.columns]
    table = table.sort_values('race_time_mae_s')[columns].reset_index(drop=True)

    print("\nResults for " + str(season) + ", best race time first (" + results_path + "):")
    print(table.round(3).to_string(index=False))

    rows = {}
    for row in table.to_dict('records'):
        rows[row['model']] = row
    if GRID_BASELINE not in rows or LAST_SEASON_PACE not in rows:
        print("\nNo baseline rows in the results: run model-eval.ipynb once to add them.")
        return table

    new = rows[name]
    checks = [
        ('race time error (s)', 'race_time_mae_s', LAST_SEASON_PACE, True),
        ('order Spearman', 'order_spearman', GRID_BASELINE, False),
        ('winner hit rate', 'winner_hit_rate', GRID_BASELINE, False),
        ('podium hit rate', 'podium_hit_rate', GRID_BASELINE, False),
    ]
    print("\n" + name + " against the baselines:")
    for label, column, baseline, lower_is_better in checks:
        mine = new[column]
        bar = rows[baseline][column]
        beats = mine < bar if lower_is_better else mine > bar
        verdict = "BEATS       " if beats else "DOESN'T BEAT"
        print("  " + verdict + " " + label + ": " + str(round(mine, 3)) + " vs " + str(round(bar, 3)) + " (" + baseline + ")")
    return table


def load_model(path):
    """
    A saved model: .json from XGBoost, or .pkl / .joblib.
    Loading a pickle runs code from the file, so only load your own files.
    """
    if path.endswith('.json'):
        model = xgb.XGBRegressor()
        model.load_model(path)
        return model
    if path.endswith(('.pkl', '.joblib')):
        return joblib.load(path)
    raise ValueError("Unknown model file: use .json (XGBoost) or .pkl / .joblib")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="Score a saved model and compare it with the models in model_results.csv.")
    parser.add_argument('model_file', help=".json from XGBoost, or .pkl / .joblib")
    parser.add_argument('name', help="the model's row name in the results")
    parser.add_argument('--kind', choices=KINDS, required=True)
    parser.add_argument('--results', default=RESULTS_PATH, help="results CSV (default: model_results.csv)")
    args = parser.parse_args()
    evaluate_new_model(args.name, load_model(args.model_file), args.kind, results_path=args.results)
