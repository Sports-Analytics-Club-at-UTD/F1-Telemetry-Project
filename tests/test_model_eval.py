"""
Tests for the model evaluation code in backend/notebooks/updated. They use a small
made-up season, so they don't need f1.csv.

Run from the repository root with the backend venv:
    backend/.venv/Scripts/python -m unittest discover -s tests
"""

import contextlib
import io
import os
import sys
import tempfile
import unittest

import numpy as np
import pandas as pd

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend", "notebooks", "updated"))

import evaluation  # noqa: E402
import race_simulation  # noqa: E402
import score_new_model  # noqa: E402

FEATURE_COLS = race_simulation.WITHIN_RACE_LAGS + ['driver_circuit_avg_laptime', 'lap', 'grid']
LAPS_IN_RACE = 5
RETIRED_DRIVER = 3


def quiet(function, *args):
    with contextlib.redirect_stdout(io.StringIO()):
        return function(*args)


def real_lap_ms(driver, lap):
    return 90000.0 + driver * 1000 + lap * 100 + (5000 if lap == 1 else 0)


def pace_by_grid(rows):
    # Faster from the front, so the predicted order is defined
    return 91000.0 + rows['grid'].values * 100


def make_laps(year):
    """Two races of three drivers, with lag features built the way the pipeline does."""
    rows = []
    for round_number in (1, 2):
        for driver in (1, 2, RETIRED_DRIVER):
            history = []
            for lap in range(1, LAPS_IN_RACE + 1):
                empty_lags = {column: 0.0 for column in race_simulation.WITHIN_RACE_LAGS}
                row = race_simulation.lag_features_from_history(history, empty_lags)
                row.update({
                    'year': year, 'round': round_number, 'driver_id': driver, 'lap': lap,
                    'is_lap1': int(lap == 1), 'grid': driver,
                    'lap_time_ms': real_lap_ms(driver, lap),
                    'driver_circuit_avg_laptime': 90000.0,
                })
                rows.append(row)
                history.append(real_lap_ms(driver, lap))
    return pd.DataFrame(rows)


def make_results(laps):
    table = laps.drop_duplicates(race_simulation.RACE_KEY)[['year', 'round', 'driver_id', 'grid']].copy()
    table['driver_ref'] = 'driver' + table['driver_id'].astype(str)
    table['qualifying_position'] = table['driver_id']
    table['position'] = table['driver_id']
    table['status'] = np.where(table['driver_id'] == RETIRED_DRIVER, 'Retired', 'Finished')
    return table


class SplitAndResults(unittest.TestCase):
    def test_split_keeps_seasons_apart(self):
        years = pd.DataFrame({'year': [2022, 2023, 2024, 2025, 2026]})
        train, val, test, regs = quiet(evaluation.split, years)
        self.assertEqual(list(train['year']), [2022, 2023])
        self.assertEqual(list(val['year']), [2024])
        self.assertEqual(list(test['year']), [2025])
        self.assertEqual(list(regs['year']), [2026])

    def test_save_results_replaces_only_the_same_model_and_season(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, 'results.csv')
            quiet(evaluation.save_results, [{'model': 'a', 'season': 2025, 'x': 1},
                                            {'model': 'b', 'season': 2025, 'x': 2}], path)
            table = quiet(evaluation.save_results, [{'model': 'a', 'season': 2025, 'x': 3}], path)
            self.assertEqual(len(table), 2)
            self.assertEqual(table[table['model'] == 'a']['x'].tolist(), [3])
            self.assertEqual(table[table['model'] == 'b']['x'].tolist(), [2])

    def test_lap_errors_split_lap_one_from_the_rest(self):
        laps = make_laps(2025)
        predicted = laps['lap_time_ms'].values + np.where(laps['is_lap1'] == 1, 4000.0, 1000.0)
        self.assertAlmostEqual(evaluation.lap1_mae_s(laps, predicted), 4.0)
        self.assertAlmostEqual(evaluation.mae_after_lap1_s(laps, predicted), 1.0)


class FinishingOrder(unittest.TestCase):
    def setUp(self):
        self.race = pd.DataFrame({
            'year': 2025, 'round': 1, 'driver_id': [1, 2, 3, 4],
            'position': [1, 2, 3, 4], 'good': [10, 20, 30, 40], 'bad': [40, 30, 20, 10],
        })

    def test_perfect_order(self):
        metrics = quiet(evaluation.race_order_metrics, self.race, 'good')
        self.assertAlmostEqual(metrics['order_spearman'], 1.0)
        self.assertEqual(metrics['winner_hit_rate'], 1.0)
        self.assertEqual(metrics['podium_hit_rate'], 1.0)

    def test_reversed_order(self):
        metrics = quiet(evaluation.race_order_metrics, self.race, 'bad')
        self.assertAlmostEqual(metrics['order_spearman'], -1.0)
        self.assertEqual(metrics['winner_hit_rate'], 0.0)
        self.assertAlmostEqual(metrics['podium_hit_rate'], 2 / 3)


class Simulation(unittest.TestCase):
    def test_lag_check_passes_on_real_laps_and_fails_on_wrong_ones(self):
        laps = make_laps(2025)
        quiet(race_simulation.check_lag_features, laps)
        laps.loc[laps['lap'] == 3, 'prev_lap_time'] += 1
        with self.assertRaises(AssertionError):
            quiet(race_simulation.check_lag_features, laps)

    def test_each_lap_is_built_on_the_predicted_lap_before_it(self):
        laps = make_laps(2025)
        first_laps = {(2025, 1, driver): 90000.0 for driver in (1, 2, RETIRED_DRIVER)}
        simulated = quiet(race_simulation.simulate_races, laps, FEATURE_COLS,
                          lambda rows: rows['prev_lap_time'].values + 1000, first_laps)
        one_driver = simulated[(simulated['round'] == 1) & (simulated['driver_id'] == 1)]
        self.assertEqual(one_driver['predicted_ms'].tolist(), [90000, 91000, 92000, 93000, 94000])

    def test_a_driver_without_a_lap_one_prediction_uses_the_lap_model(self):
        laps = make_laps(2025)
        simulated = quiet(race_simulation.simulate_races, laps, FEATURE_COLS,
                          lambda rows: np.full(len(rows), 80000.0), {})
        self.assertTrue((simulated['predicted_ms'] == 80000.0).all())

    def test_race_time_error_is_positive_when_too_slow_and_skips_retired_drivers(self):
        laps = make_laps(2025)
        simulated = laps.copy()
        simulated['predicted_ms'] = simulated['lap_time_ms'] + 1000
        table = race_simulation.race_time_errors(simulated, make_results(laps))
        self.assertNotIn(RETIRED_DRIVER, table['driver_id'].tolist())
        self.assertTrue((table['error_s'] == LAPS_IN_RACE).all())


class Scoring(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.path = os.path.join(self.folder.name, 'results.csv')
        self.seasons = {2025: make_laps(2025), 2026: make_laps(2026)}
        self.results = pd.concat([make_results(laps) for laps in self.seasons.values()])

    def score_model(self, predict, lap1_by_season=None):
        return quiet(evaluation.score_model, 'model', predict, self.seasons, FEATURE_COLS,
                     self.results, self.path, lap1_by_season)

    def score_whole_race(self, predict):
        return quiet(evaluation.score_whole_race, 'model', predict, self.seasons, self.results, self.path)

    def test_score_model_saves_one_row_per_season_with_every_score(self):
        table = self.score_model(pace_by_grid)
        self.assertEqual(table['season'].tolist(), [2025, 2026])

        errors = []
        for driver in (1, 2):
            real_total = sum(real_lap_ms(driver, lap) for lap in range(1, LAPS_IN_RACE + 1))
            errors.append(abs((91000.0 + driver * 100) * LAPS_IN_RACE - real_total) / 1000)
        expected = np.mean(errors)
        self.assertAlmostEqual(table['race_time_mae_s'].iloc[0], expected)
        self.assertEqual(table['finishers'].iloc[0], 4)
        self.assertEqual(table['races'].iloc[0], 2)
        self.assertFalse(table[['lap1_mae_s', 'lap_mae_s', 'order_spearman']].isna().any().any())

    def test_score_model_uses_the_lap_one_model_and_leaves_its_error_blank(self):
        first_laps = {(2025, round_number, driver): 50000.0
                      for round_number in (1, 2) for driver in (1, 2, RETIRED_DRIVER)}
        table = self.score_model(pace_by_grid, {2025: first_laps})
        with_lap1, without_lap1 = table.iloc[0], table.iloc[1]
        self.assertTrue(np.isnan(with_lap1['lap1_mae_s']))
        self.assertFalse(np.isnan(without_lap1['lap1_mae_s']))
        self.assertLess(with_lap1['race_time_mean_error_s'], without_lap1['race_time_mean_error_s'])

    def test_scoring_a_model_again_replaces_its_rows(self):
        self.score_model(pace_by_grid)
        table = self.score_model(lambda rows: pace_by_grid(rows) + 1000)
        self.assertEqual(len(table), 2)

    def test_whole_race_scores_a_perfect_model_as_perfect(self):
        def perfect(laps):
            return [real_lap_ms(driver, lap) for driver, lap in zip(laps['driver_id'], laps['lap'])]

        table = self.score_whole_race(perfect)
        self.assertEqual(len(table), 2)
        self.assertTrue((table['race_time_mae_s'] == 0).all())
        self.assertTrue((table['lap_mae_s'] == 0).all())
        self.assertTrue((table['lap1_mae_s'] == 0).all())
        self.assertTrue((table['winner_hit_rate'] == 1).all())

    def test_whole_race_model_cannot_read_real_race_data(self):
        for column in evaluation.REAL_RACE_COLUMNS:
            with self.assertRaises(KeyError, msg=column):
                self.score_whole_race(lambda laps: laps[column].values)
        self.assertIn('lap_time_ms', self.seasons[2025].columns)

    def test_whole_race_rejects_the_wrong_number_of_laps(self):
        with self.assertRaises(AssertionError):
            self.score_whole_race(lambda laps: np.full(len(laps) - 1, 91000.0))

    def test_whole_race_rejects_missing_predictions(self):
        with self.assertRaises(AssertionError):
            self.score_whole_race(lambda laps: np.full(len(laps), np.nan))

    def test_pre_race_columns_leave_out_real_race_data(self):
        self.assertEqual(evaluation.pre_race_columns(FEATURE_COLS), ['lap', 'grid'])


class TotalPerDriver(unittest.TestCase):
    def test_one_row_per_driver_takes_the_first_lap(self):
        shuffled = make_laps(2025).sample(frac=1, random_state=1)
        drivers = evaluation.one_row_per_driver(shuffled)
        self.assertEqual(len(drivers), 6)
        self.assertTrue((drivers['lap'] == 1).all())

    def test_finisher_totals_leave_out_retired_drivers(self):
        laps = make_laps(2025)
        totals = evaluation.finisher_totals(laps, make_results(laps))
        self.assertNotIn(RETIRED_DRIVER, totals['driver_id'].tolist())
        expected = sum(real_lap_ms(1, lap) for lap in range(1, LAPS_IN_RACE + 1))
        self.assertEqual(totals[totals['driver_id'] == 1]['total_ms'].tolist(), [expected, expected])

    def test_spread_total_adds_back_up_when_drivers_ran_different_laps(self):
        laps = make_laps(2025)
        laps = laps[~((laps['driver_id'] == 2) & (laps['lap'] == 3))].sample(frac=1, random_state=1)
        drivers = evaluation.one_row_per_driver(laps)
        totals = drivers['driver_id'].values * 100000.0

        spread = laps.assign(predicted=evaluation.spread_total(laps, drivers, totals))
        added_up = spread.groupby(race_simulation.RACE_KEY)['predicted'].sum().reset_index()
        np.testing.assert_allclose(added_up['predicted'], added_up['driver_id'] * 100000.0)


class NewModelScorer(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = folder.name
        self.path = os.path.join(self.folder, 'results.csv')

        seasons = [make_laps(year) for year in (2023, 2024, 2025, 2026)]
        df = pd.concat(seasons, ignore_index=True)
        self.data = score_new_model.SimpleNamespace(
            df=df, train=seasons[0], val=seasons[1], test=seasons[2], regs=seasons[3],
            feature_cols=FEATURE_COLS, pre_race_cols=evaluation.pre_race_columns(FEATURE_COLS),
            target='lap_time_ms', race_results=pd.concat([make_results(laps) for laps in seasons]),
        )

        baselines = []
        for season in (2025, 2026):
            baselines.append({'model': evaluation.GRID_BASELINE, 'season': season, 'order_spearman': 0.5,
                              'winner_hit_rate': 0.5, 'podium_hit_rate': 0.5})
            baselines.append({'model': evaluation.LAST_SEASON_PACE, 'season': season, 'race_time_mae_s': 100.0,
                              'order_spearman': 0.1, 'winner_hit_rate': 0.0, 'podium_hit_rate': 0.3})
        quiet(evaluation.save_results, baselines, self.path)

    def evaluate(self, name, model, kind, **options):
        printed = io.StringIO()
        with contextlib.redirect_stdout(printed):
            table = score_new_model.evaluate_new_model(name, model, kind, data=self.data,
                                                       results_path=self.path, **options)
        return table, printed.getvalue()

    def saved_models(self):
        return pd.read_csv(self.path)['model'].tolist()

    def fitted(self, columns):
        from sklearn.linear_model import LinearRegression
        train = self.data.train
        return LinearRegression().fit(train[columns], train['lap_time_ms'])

    def test_a_fitted_model_is_scored_on_its_own_columns(self):
        table, printed = self.evaluate('new', self.fitted(['lap', 'grid']), 'whole_race')
        self.assertIn('new', table['model'].tolist())
        self.assertEqual(self.saved_models().count('new'), 2)
        self.assertEqual(self.saved_models().count(evaluation.GRID_BASELINE), 2)
        self.assertIn("new against the baselines", printed)

    def test_a_lap_by_lap_model_on_some_columns(self):
        table, printed = self.evaluate('new', self.fitted(['prev_lap_time', 'grid']), 'lap_by_lap')
        self.assertEqual(self.saved_models().count('new'), 2)

    def test_verdict_against_the_baselines(self):
        def perfect(laps):
            return [real_lap_ms(driver, lap) for driver, lap in zip(laps['driver_id'], laps['lap'])]

        def slow_and_backwards(laps):
            return 200000.0 - laps['driver_id'].values * 1000

        table, printed = self.evaluate('perfect', perfect, 'whole_race')
        self.assertEqual(printed.count("BEATS       "), 4)
        self.assertNotIn("DOESN'T BEAT", printed)

        # Two finishers per race, so the podium can't be missed; the other three must fail
        table, printed = self.evaluate('bad', slow_and_backwards, 'whole_race')
        for label in ("race time error", "order Spearman", "winner hit rate"):
            self.assertIn("DOESN'T BEAT " + label, printed)
        self.assertEqual(table['model'].iloc[0], 'perfect')

    def test_whole_race_model_trained_on_real_race_data_is_refused(self):
        with self.assertRaisesRegex(ValueError, 'prev_lap_time'):
            self.evaluate('new', self.fitted(['prev_lap_time', 'grid']), 'whole_race')
        self.assertNotIn('new', self.saved_models())

    def test_model_on_columns_the_features_dont_have(self):
        train = self.data.train.assign(position_on_lap=1.0)
        from sklearn.linear_model import LinearRegression
        model = LinearRegression().fit(train[['position_on_lap', 'grid']], train['lap_time_ms'])
        with self.assertRaisesRegex(ValueError, 'position_on_lap'):
            self.evaluate('new', model, 'lap_by_lap')

    def test_model_without_feature_names_asks_for_a_function(self):
        from sklearn.linear_model import LinearRegression
        model = LinearRegression().fit(np.array([[1.0], [2.0]]), [1.0, 2.0])
        with self.assertRaisesRegex(ValueError, 'function'):
            self.evaluate('new', model, 'whole_race')

    def test_baseline_names_are_refused(self):
        before = pd.read_csv(self.path)
        for name in score_new_model.REFERENCE_MODELS:
            with self.assertRaises(ValueError):
                self.evaluate(name, self.fitted(['lap', 'grid']), 'whole_race')
        pd.testing.assert_frame_equal(pd.read_csv(self.path), before)

    def test_wrong_options_are_refused(self):
        with self.assertRaises(ValueError):
            self.evaluate('new', self.fitted(['lap', 'grid']), 'whole race')
        with self.assertRaises(ValueError):
            self.evaluate('new', self.fitted(['lap', 'grid']), 'whole_race', lap1_by_season={})

    def test_results_without_baselines_say_how_to_add_them(self):
        path = os.path.join(self.folder, 'empty.csv')
        quiet(evaluation.save_results, [{'model': 'new', 'season': 2025, 'race_time_mae_s': 1.0}], path)
        printed = io.StringIO()
        with contextlib.redirect_stdout(printed):
            score_new_model.compare('new', path)
        self.assertIn("run model-eval.ipynb", printed.getvalue())

    def test_saved_xgboost_model_loads_with_its_columns(self):
        import xgboost as xgb
        train = self.data.train
        model = xgb.XGBRegressor(n_estimators=5).fit(train[['lap', 'grid']], train['lap_time_ms'])
        path = os.path.join(self.folder, 'model.json')
        model.save_model(path)

        loaded = score_new_model.load_model(path)
        self.assertEqual([str(column) for column in loaded.feature_names_in_], ['lap', 'grid'])
        np.testing.assert_allclose(loaded.predict(train[['lap', 'grid']]), model.predict(train[['lap', 'grid']]))
        with self.assertRaises(ValueError):
            score_new_model.load_model(os.path.join(self.folder, 'model.txt'))


if __name__ == "__main__":
    unittest.main()
