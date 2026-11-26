"""
Tests for backend/notebooks/updated/build_lap_dataset.py. They use small made-up laps, so
they need neither FastF1 nor the real f1.csv.

Run from the repository root with the backend venv:
    backend/.venv/Scripts/python -m unittest discover -s tests
"""

import os
import sys
import unittest

import pandas as pd

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend", "notebooks", "updated"))

import build_lap_dataset as build  # noqa: E402


def seconds(count):
    """A FastF1-style time: this many seconds into the session."""
    return pd.to_timedelta(count, unit='s')


def f1_rows(race_id, driver_id, driver_code, laps, round_number='1'):
    """Rows shaped like f1.csv (all text) for one driver in one race."""
    return pd.DataFrame({
        'race_id': race_id,
        'year': '2024',
        'round': round_number,
        'driver_id': driver_id,
        'driver_code': driver_code,
        'lap': [str(lap) for lap in laps],
        'lap_time_ms': ['9' + str(lap) + '000.0' for lap in laps],
        'air_temp': '21.4',
    })


def fastf1_laps(driver_code, lap_numbers, track_status=None, pit_in_laps=(), pit_out_laps=()):
    """FastF1-style laps for one driver. Lap n ends n minutes into the session."""
    pit_in_times = []
    pit_out_times = []
    for lap in lap_numbers:
        pit_in_times.append(3600 if lap in pit_in_laps else None)
        pit_out_times.append(3600 if lap in pit_out_laps else None)

    stints = []
    for lap in lap_numbers:
        stints.append(1.0 if lap < 3 else 2.0)

    if track_status is None:
        track_status = ['1'] * len(lap_numbers)

    return pd.DataFrame({
        'Driver': driver_code,
        'LapNumber': [float(lap) for lap in lap_numbers],
        'Stint': stints,
        'TrackStatus': track_status,
        'PitInTime': pd.to_timedelta(pit_in_times, unit='s'),
        'PitOutTime': pd.to_timedelta(pit_out_times, unit='s'),
        'Time': [seconds(60 * lap) for lap in lap_numbers],
    })


def fastf1_weather():
    """FastF1-style weather: one sample a minute, 5 seconds after the minute. Air temp = the minute."""
    minutes = [0, 1, 2, 3, 4, 5]
    return pd.DataFrame({
        'Time': [seconds(60 * minute + 5) for minute in minutes],
        'AirTemp': [float(minute) for minute in minutes],
        'TrackTemp': [30.0 + minute for minute in minutes],
        'Humidity': 50.0,
        'Rainfall': [minute >= 4 for minute in minutes],
        'WindSpeed': 2.0,
    })


class TrackStatusTest(unittest.TestCase):
    def test_each_code_sets_its_own_flag(self):
        """Codes 2, 4, 5, 6 and 7 set yellow, safety car, red flag and VSC."""
        status = pd.Series(['1', '2', '4', '5', '6', '7'])
        flags = build.parse_track_status(status)
        self.assertEqual(flags['is_yellow'].tolist(), [0, 1, 0, 0, 0, 0])
        self.assertEqual(flags['is_safety_car'].tolist(), [0, 0, 1, 0, 0, 0])
        self.assertEqual(flags['is_red_flag'].tolist(), [0, 0, 0, 1, 0, 0])
        self.assertEqual(flags['is_vsc'].tolist(), [0, 0, 0, 0, 1, 1])

    def test_a_lap_with_several_codes_sets_several_flags(self):
        """The status '671' is a VSC lap that also shows the VSC ending, so only the VSC flag is set."""
        flags = build.parse_track_status(pd.Series(['671']))
        self.assertEqual(flags['is_vsc'].tolist(), [1])
        self.assertEqual(flags['is_safety_car'].tolist(), [0])

    def test_yellow_and_safety_car_together(self):
        """The status '124' sets both the yellow and the safety car flags."""
        flags = build.parse_track_status(pd.Series(['124']))
        self.assertEqual(flags.iloc[0].tolist(), [1, 0, 0, 1])

    def test_empty_or_missing_status_sets_no_flags(self):
        """An empty or missing status gives all zeros."""
        flags = build.parse_track_status(pd.Series(['', None]))
        self.assertEqual(flags.sum().sum(), 0)


class LapExtrasTest(unittest.TestCase):
    def test_pit_in_and_out_laps(self):
        """A lap with a PitInTime is a pit in lap, and one with a PitOutTime is a pit out lap."""
        laps = fastf1_laps('VER', [1, 2, 3], pit_in_laps=[2], pit_out_laps=[3])
        extras = build.lap_extras(laps, fastf1_weather())
        self.assertEqual(extras['pit_in_lap'].tolist(), [0, 1, 0])
        self.assertEqual(extras['pit_out_lap'].tolist(), [0, 0, 1])

    def test_stint_and_track_status_are_copied(self):
        """The stint and the track status text come through, and the flags are worked out from the status."""
        laps = fastf1_laps('VER', [1, 3], track_status=['1', '671'])
        extras = build.lap_extras(laps, fastf1_weather())
        self.assertEqual(extras['stint'].tolist(), ['1', '2'])
        self.assertEqual(extras['track_status'].tolist(), ['1', '671'])
        self.assertEqual(extras['is_vsc'].tolist(), [0, 1])

    def test_weather_is_the_sample_nearest_the_end_of_the_lap(self):
        """Each lap gets the weather sample nearest its end time, and rain is turned into 0 or 1."""
        laps = fastf1_laps('VER', [1, 2, 4])
        extras = build.lap_extras(laps, fastf1_weather())
        self.assertEqual(extras['lap_air_temp'].tolist(), [1.0, 2.0, 4.0])
        self.assertEqual(extras['lap_track_temp'].tolist(), [31.0, 32.0, 34.0])
        self.assertEqual(extras['lap_rainfall'].tolist(), [0.0, 0.0, 1.0])

    def test_a_lap_without_an_end_time_has_no_weather(self):
        """If FastF1 has no end time for a lap, its weather is empty and the other laps are not affected."""
        laps = fastf1_laps('VER', [1, 2])
        laps.loc[1, 'Time'] = pd.NaT
        extras = build.lap_extras(laps, fastf1_weather())
        self.assertEqual(extras['lap_air_temp'][0], 1.0)
        self.assertTrue(pd.isna(extras['lap_air_temp'][1]))


class AddExtrasTest(unittest.TestCase):
    def setUp(self):
        # Race 10: VER does 3 laps, HAM retires after 2. Race 11 is one FastF1 failed for.
        self.f1 = pd.concat([
            f1_rows('10', '1', 'VER', [1, 2, 3]),
            f1_rows('10', '2', 'HAM', [1, 2]),
            f1_rows('11', '1', 'VER', [1, 2], round_number='2'),
        ], ignore_index=True)

        verstappen_laps = fastf1_laps('VER', [1, 2, 3], track_status=['1', '4', '1'])
        hamilton_laps = fastf1_laps('HAM', [1, 2], pit_in_laps=[2])
        all_laps = pd.concat([verstappen_laps, hamilton_laps], ignore_index=True)
        extras = build.lap_extras(all_laps, fastf1_weather())
        extras['race_id'] = '10'

        self.result = build.add_extras(self.f1, extras)

    def test_existing_columns_pass_through_unchanged(self):
        """Every column the input already had is the same after adding the extras."""
        original_columns = list(self.f1.columns)
        pd.testing.assert_frame_equal(self.result[original_columns], self.f1)

    def test_no_rows_are_added_or_lost(self):
        """The result has the same number of rows, and a driver who retired keeps only the laps they drove."""
        self.assertEqual(len(self.result), len(self.f1))
        hamilton = self.result[self.result['driver_code'] == 'HAM']
        self.assertEqual(hamilton['lap'].tolist(), ['1', '2'])

    def test_extras_land_on_the_right_lap(self):
        """Safety car, weather and pit flags end up on the lap they belong to."""
        in_race_10 = self.result['race_id'] == '10'
        verstappen = self.result[in_race_10 & (self.result['driver_code'] == 'VER')]
        self.assertEqual(verstappen['is_safety_car'].tolist(), ['0', '1', '0'])
        self.assertEqual(verstappen['lap_air_temp'].tolist(), [1.0, 2.0, 3.0])

        hamilton = self.result[self.result['driver_code'] == 'HAM']
        self.assertEqual(hamilton['pit_in_lap'].tolist(), ['0', '1'])

    def test_a_race_without_fastf1_data_is_empty(self):
        """Rows of a race with no FastF1 data have empty extra columns and has_fastf1 = 0."""
        failed_race = self.result[self.result['race_id'] == '11']
        self.assertEqual(failed_race['has_fastf1'].tolist(), [0, 0])
        for column in build.EXTRA_COLUMNS:
            self.assertEqual(failed_race[column].tolist(), ['', ''], column)

    def test_rows_with_fastf1_data_are_marked(self):
        """Rows that got FastF1 data have has_fastf1 = 1."""
        loaded_race = self.result[self.result['race_id'] == '10']
        self.assertEqual(loaded_race['has_fastf1'].tolist(), [1, 1, 1, 1, 1])


class KeyTest(unittest.TestCase):
    def test_a_duplicate_race_driver_lap_fails(self):
        """Two rows for the same race, driver and lap raise an error."""
        first = f1_rows('10', '1', 'VER', [1, 2])
        repeated_lap = f1_rows('10', '1', 'VER', [2])
        df = pd.concat([first, repeated_lap], ignore_index=True)
        with self.assertRaises(ValueError):
            build.check_unique_keys(df)

    def test_a_race_in_both_files_fails(self):
        """Combining f1.csv with restored rows that it already has raises an error."""
        f1 = f1_rows('10', '1', 'VER', [1])
        with self.assertRaises(ValueError):
            build.combine(f1, f1)

    def test_combine_sorts_by_season_round_driver_and_lap(self):
        """The combined rows are in f1.csv's order, with the restored race in its place by round."""
        later_round = f1_rows('20', '1', 'VER', [1], round_number='3')
        first_round = f1_rows('10', '2', 'HAM', [2, 1])
        f1 = pd.concat([later_round, first_round], ignore_index=True)
        restored = f1_rows('15', '1', 'VER', [1], round_number='2')

        combined = build.combine(f1, restored)
        self.assertEqual(combined['race_id'].tolist(), ['10', '10', '15', '20'])
        self.assertEqual(combined['lap'].tolist(), ['1', '2', '1', '1'])


class QualifyingTimeTest(unittest.TestCase):
    def test_minutes_and_seconds_become_milliseconds(self):
        """A time like 1:30.031 becomes 90031, and no time becomes 0."""
        self.assertEqual(build.lap_time_to_ms('1:30.031'), '90031')
        self.assertEqual(build.lap_time_to_ms(build.NA), '0')
        self.assertEqual(build.lap_time_to_ms(''), '0')


if __name__ == "__main__":
    unittest.main()
