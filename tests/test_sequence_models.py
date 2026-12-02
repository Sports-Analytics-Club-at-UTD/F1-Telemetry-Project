"""
Tests for backend/notebooks/updated/sequence_models.py. They use a few made-up laps and tiny
networks, so they need neither the dataset nor a trained model.

Run from the repository root with the backend venv:
    backend/.venv/Scripts/python -m unittest discover -s tests
"""

import os
import sys
import unittest

import numpy as np
import pandas as pd
import torch

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend", "notebooks", "updated"))

import sequence_models  # noqa: E402


def tiny_setup():
    """The parts of prepare_setup()'s output the networks need: one input of each kind."""
    setup = {}
    setup['static_numeric_cols'] = ['grid']
    setup['lap_numeric_cols'] = ['lap']
    setup['static_category_cols'] = ['driver_ref_enc']
    setup['lap_category_cols'] = ['compound']
    setup['category_codes'] = {'driver_ref_enc': {10: 1, 20: 2}, 'compound': {0: 1, 1: 2}}
    return setup


def race(length, seed):
    """Made-up inputs for one driver's race."""
    generator = np.random.default_rng(seed)
    one_race = {}
    one_race['static_numeric'] = generator.normal(size=1).astype(np.float32)
    one_race['static_categories'] = np.array([generator.integers(0, 3)], dtype=np.int64)
    one_race['lap_numeric'] = generator.normal(size=(length, 1)).astype(np.float32)
    one_race['lap_categories'] = generator.integers(0, 3, size=(length, 1)).astype(np.int64)
    return one_race


def batch_of(races):
    """A batch shaped like make_batch()'s, padded with zeros to the longest race."""
    longest = 0
    for one_race in races:
        longest = max(longest, len(one_race['lap_numeric']))

    lap_numeric = np.zeros((len(races), longest, 1), dtype=np.float32)
    lap_categories = np.zeros((len(races), longest, 1), dtype=np.int64)
    lengths = []
    for number in range(len(races)):
        length = len(races[number]['lap_numeric'])
        lap_numeric[number, :length] = races[number]['lap_numeric']
        lap_categories[number, :length] = races[number]['lap_categories']
        lengths.append(length)

    static_numeric = []
    static_categories = []
    for one_race in races:
        static_numeric.append(one_race['static_numeric'])
        static_categories.append(one_race['static_categories'])

    batch = {}
    batch['lengths'] = torch.tensor(lengths)
    batch['static_numeric'] = torch.from_numpy(np.stack(static_numeric))
    batch['static_categories'] = torch.from_numpy(np.stack(static_categories))
    batch['lap_numeric'] = torch.from_numpy(lap_numeric)
    batch['lap_categories'] = torch.from_numpy(lap_categories)
    return batch


class BuildSequencesTest(unittest.TestCase):

    def test_laps_come_out_in_order_for_each_driver(self):
        rows = pd.DataFrame({
            'year': [2025, 2025, 2025, 2025, 2025],
            'round': [1, 1, 1, 1, 1],
            'driver_id': [7, 3, 7, 3, 7],
            'lap': [2, 1, 1, 2, 3],
        })
        sequences = sequence_models.build_sequences(rows)

        self.assertEqual(len(sequences), 2)
        # driver 3: rows 1 (lap 1) and 3 (lap 2); driver 7: rows 2, 0, 4 (laps 1, 2, 3)
        self.assertEqual(list(sequences[0]), [1, 3])
        self.assertEqual(list(sequences[1]), [2, 0, 4])


class CategoryInputsTest(unittest.TestCase):

    def test_values_training_never_saw_become_unknown(self):
        rows = pd.DataFrame({'driver_ref_enc': [10, 20, 99]})
        codes = sequence_models.category_inputs(tiny_setup(), rows, ['driver_ref_enc'])
        self.assertEqual(list(codes[:, 0]), [1, 2, 0])


class PaddingTest(unittest.TestCase):

    def check_padding_changes_nothing(self, settings):
        torch.manual_seed(0)
        network = sequence_models.build_network(tiny_setup(), settings)
        network.eval()

        short_race = race(5, seed=1)
        long_race = race(12, seed=2)
        with torch.no_grad():
            alone = network(batch_of([short_race]))
            padded = network(batch_of([short_race, long_race]))

        self.assertEqual(padded.shape, (2, 12))
        self.assertTrue(torch.allclose(alone[0], padded[0, :5], atol=1e-6))

    def test_tcn_ignores_padding(self):
        settings = {'network': 'tcn', 'channels': 8, 'blocks': 3, 'kernel_size': 3, 'dropout': 0.0}
        self.check_padding_changes_nothing(settings)

    def test_lstm_ignores_padding(self):
        settings = {'network': 'lstm', 'hidden_size': 8, 'layers': 2, 'dropout': 0.0}
        self.check_padding_changes_nothing(settings)

    def test_tft_ignores_padding(self):
        settings = {'network': 'tft', 'hidden_size': 8, 'heads': 2, 'dropout': 0.0}
        self.check_padding_changes_nothing(settings)


class VariableSelectionTest(unittest.TestCase):

    def test_tft_input_weights_add_up_to_one(self):
        torch.manual_seed(0)
        settings = {'network': 'tft', 'hidden_size': 8, 'heads': 2, 'dropout': 0.0}
        network = sequence_models.build_network(tiny_setup(), settings)
        network.eval()
        with torch.no_grad():
            network(batch_of([race(5, seed=1), race(7, seed=2)]))

        # 2 race-level inputs (grid, driver) and 2 lap-level inputs (lap, compound)
        self.assertEqual(network.last_static_weights.shape, (2, 2))
        self.assertEqual(network.last_lap_weights.shape, (2, 7, 2))
        self.assertTrue(torch.allclose(network.last_static_weights.sum(dim=-1), torch.ones(2), atol=1e-6))
        self.assertTrue(torch.allclose(network.last_lap_weights.sum(dim=-1), torch.ones(2, 7), atol=1e-6))


if __name__ == '__main__':
    unittest.main()
