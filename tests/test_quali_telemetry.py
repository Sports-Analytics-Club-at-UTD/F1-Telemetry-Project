"""
Tests for backend/notebooks/updated/build_quali_telemetry.py. They use a made-up lap, so they
need neither FastF1 nor the real data.

Run from the repository root with the backend venv:
    backend/.venv/Scripts/python -m unittest discover -s tests
"""

import os
import sys
import unittest

import numpy as np
import pandas as pd

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend", "notebooks", "updated"))

import build_quali_telemetry as quali  # noqa: E402


def made_up_lap(sample_count, lap_length):
    """A lap at full throttle on the first half and braking on the second half."""
    distance = np.linspace(0, lap_length, sample_count)
    first_half = distance < lap_length / 2
    return pd.DataFrame({
        'Distance': distance,
        'Speed': np.where(first_half, 300.0, 100.0),
        'Throttle': np.where(first_half, 100.0, 0.0),
        'Brake': ~first_half,
    })


class BinLapTests(unittest.TestCase):
    def test_bins_follow_share_of_lap_not_metres(self):
        short = quali.bin_lap(made_up_lap(1000, 3000))
        long = quali.bin_lap(made_up_lap(1000, 7000))
        self.assertEqual(short, long)

    def test_values_land_in_the_right_bins(self):
        row = quali.bin_lap(made_up_lap(1000, 5000))
        self.assertEqual(row['speed_00'], 300.0)
        self.assertEqual(row['throttle_00'], 100.0)
        self.assertEqual(row['brake_00'], 0.0)
        self.assertEqual(row['speed_49'], 100.0)
        self.assertEqual(row['brake_49'], 1.0)
        self.assertEqual(len(row), quali.BIN_COUNT * len(quali.CHANNELS))

    def test_empty_bins_are_filled(self):
        lap = made_up_lap(1000, 5000)
        # remove every sample from the 10th bin
        in_bin_10 = (lap['Distance'] >= 1000) & (lap['Distance'] < 1100)
        row = quali.bin_lap(lap[~in_bin_10])
        self.assertEqual(row['speed_10'], 300.0)

    def test_too_few_samples_gives_none(self):
        self.assertIsNone(quali.bin_lap(made_up_lap(10, 5000)))


class RelativeToFieldTests(unittest.TestCase):
    def test_subtracts_the_median_of_the_same_race_only(self):
        table = pd.DataFrame({
            'race_id': [1, 1, 1, 2, 2],
            'speed_00': [300.0, 310.0, 320.0, 200.0, 210.0],
        })
        result = quali.relative_to_field(table, ['speed_00'])
        self.assertEqual(list(result['speed_00']), [-10.0, 0.0, 10.0, -5.0, 5.0])
        self.assertEqual(list(table['speed_00']), [300.0, 310.0, 320.0, 200.0, 210.0])


if __name__ == '__main__':
    unittest.main()
