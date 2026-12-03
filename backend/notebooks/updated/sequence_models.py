"""
Shared code for the sequence lap-time models in training/ (LSTM, TCN, TFT): inputs, batches,
the networks, the loss, training, tuning and prediction.

Every model reads a driver's whole race and predicts every lap at once from inputs known
before the race, so it can't drift the way lap-history models do (#16). Each one is trained
twice: 'direct' learns the lap time minus the team baseline, 'stacked' learns what the
universal XGBoost gets wrong.

From a notebook in training/:

    sys.path.insert(0, '..')
    from sequence_models import prepare_setup, tune, train_ensemble, lap_time_function

    setup = prepare_setup(data, '../../../../data/laps_v1.csv', '../../../src/model/universal_xgboost')
    settings = {'network': 'tcn', 'channels': 64, ...}
    ensembles = train_ensemble(setup, settings, [0, 1, 2], 30)
"""

import copy

import joblib
import numpy as np
import optuna
import pandas as pd
import torch
import xgboost as xgb
from torch import nn

from race_simulation import RACE_KEY, race_time_errors

BASELINE = 'constructor_prev3_avg_laptime'
LAP1_WEIGHT = 5
BATCH_SIZE = 64

CATEGORY_COLS = ['circuit_ref_enc', 'driver_ref_enc', 'constructor_id_enc', 'compound']
# the raw ids repeat the encoded ones, and as scaled numbers they mean nothing
DROPPED_COLS = ['circuit_id', 'driver_id']
NEUTRAL_FLAGS = ['is_safety_car', 'is_vsc', 'is_red_flag']
LAP_KEY = ['year', 'round', 'driver_id', 'lap']
VARIANTS = ['direct', 'stacked']

EMBEDDING_SIZE = 8
UNKNOWN_ID_SHARE = 0.05
HUBER_DELTA_S = 5.0
RECENCY_HALF_LIFE_YEARS = 8
LAST_TRAIN_YEAR = 2023
WEIGHT_DECAY = 0.0001
PATIENCE = 5


# ---------------------------------------------------------------- sequences and inputs

def build_sequences(rows):
    """One sequence per driver per race: the row positions of its laps, in lap order."""
    rows = rows.reset_index(drop=True)
    rows['row_position'] = np.arange(len(rows))
    rows = rows.sort_values(RACE_KEY + ['lap'])

    sequences = []
    for key, race_rows in rows.groupby(RACE_KEY, sort=False):
        sequences.append(race_rows['row_position'].to_numpy())
    return sequences


def pad_values(sequences, values):
    """One value per lap, padded with zeros up to the longest sequence."""
    longest = 0
    for positions in sequences:
        longest = max(longest, len(positions))

    batch = np.zeros((len(sequences), longest), dtype=np.float32)
    for number in range(len(sequences)):
        positions = sequences[number]
        batch[number, :len(positions)] = values[positions]
    return torch.from_numpy(batch)


def is_race_level(train, column):
    """True when the column never changes within a driver's race."""
    values_per_race = train.groupby(RACE_KEY)[column].nunique()
    return values_per_race.max() == 1


def category_inputs(setup, rows, columns):
    """Category codes from training; anything training never saw becomes 0, 'unknown'."""
    table = np.zeros((len(rows), len(columns)), dtype=np.int64)
    for number in range(len(columns)):
        column = columns[number]
        codes = rows[column].map(setup['category_codes'][column]).fillna(0)
        table[:, number] = codes.to_numpy(dtype=np.int64)
    return table


def numeric_inputs(setup, rows, columns):
    """Numeric columns scaled with the training seasons' mean and spread."""
    scaled = (rows[columns] - setup['feature_means'][columns]) / setup['feature_stds'][columns]
    return scaled.to_numpy(dtype=np.float32)


def lap_weights(setup, rows):
    """Lap 1 counts LAP1_WEIGHT times; safety car, VSC and red flag laps count 0."""
    keyed = rows[LAP_KEY].merge(setup['flags'], on=LAP_KEY, how='left')
    assert len(keyed) == len(rows), "joining the flags changed the number of laps"

    neutral = np.zeros(len(rows), dtype=bool)
    for column in NEUTRAL_FLAGS:
        neutral = neutral | (keyed[column].fillna(0).to_numpy() == 1)

    weights = np.where(rows['is_lap1'] == 1, LAP1_WEIGHT, 1.0)
    weights = np.where(neutral, 0.0, weights)
    return weights.astype(np.float32)


def recency_weights(rows):
    """A season's weight halves every RECENCY_HALF_LIFE_YEARS before LAST_TRAIN_YEAR."""
    years_back = LAST_TRAIN_YEAR - rows['year'].to_numpy()
    weights = 0.5 ** (years_back / RECENCY_HALF_LIFE_YEARS)
    return weights.astype(np.float32)


# ---------------------------------------------------------------- the XGBoost base for 'stacked'

def train_xgboost(rows, val_rows, pre_race_cols, target):
    """An XGBoost with the universal model's settings, for out-of-fold errors."""
    weights = np.where(rows['is_lap1'] == 1, LAP1_WEIGHT, 1)
    val_weights = np.where(val_rows['is_lap1'] == 1, LAP1_WEIGHT, 1)

    model = xgb.XGBRegressor(
        n_estimators=3000,
        learning_rate=0.05,
        max_depth=6,
        subsample=0.8,
        colsample_bytree=0.8,
        tree_method='hist',
        early_stopping_rounds=100,
    )
    model.fit(
        rows[pre_race_cols],
        rows[target] - rows[BASELINE],
        sample_weight=weights,
        eval_set=[(val_rows[pre_race_cols], val_rows[target] - val_rows[BASELINE])],
        sample_weight_eval_set=[val_weights],
        verbose=False,
    )
    print("XGBoost best round:", model.best_iteration)
    return model


def xgb_lap_times(setup, model, rows):
    # the saved live XGBoost may be fed fewer columns than setup has (e.g. without telemetry, #20)
    columns = model.get_booster().feature_names
    return model.predict(rows[columns]) + rows[BASELINE].to_numpy()


def scoring_base_ms(setup, variant, rows):
    """What the network's output is added to: the baseline, or the live XGBoost's lap time."""
    if variant == 'stacked':
        return xgb_lap_times(setup, setup['live_xgb'], rows)
    return rows[BASELINE].to_numpy()


# ---------------------------------------------------------------- everything worked out once

def prepare_inputs(setup, rows, base_ms):
    """The sequences, inputs and base for a set of rows."""
    prepared = {}
    prepared['sequences'] = build_sequences(rows)
    prepared['static_numeric'] = numeric_inputs(setup, rows, setup['static_numeric_cols'])
    prepared['lap_numeric'] = numeric_inputs(setup, rows, setup['lap_numeric_cols'])
    prepared['static_categories'] = category_inputs(setup, rows, setup['static_category_cols'])
    prepared['lap_categories'] = category_inputs(setup, rows, setup['lap_category_cols'])
    prepared['base_ms'] = base_ms
    return prepared


def add_targets(prepared, rows, target, weights):
    """Targets (seconds from the base) and weights, for rows whose lap times are known."""
    difference = (rows[target].to_numpy() - prepared['base_ms']) / 1000
    prepared['targets'] = difference.astype(np.float32)
    prepared['lap_weights'] = weights
    prepared['recency'] = recency_weights(rows)
    prepared['ones'] = np.ones(len(rows), dtype=np.float32)


def prepare_setup(data, data_path, xgb_model_dir):
    """
    Everything the sequence models share, from load_data()'s output: the input columns,
    category codes and scaling (from the training seasons), the safety car flags, the
    out-of-fold XGBoost base, and the prepared training and 2024 rows for both variants.
    """
    train_rows = data.train.reset_index(drop=True)
    val_rows = data.val.reset_index(drop=True)

    setup = {}
    setup['data'] = data
    setup['pre_race_cols'] = data.pre_race_cols
    setup['val_rows'] = val_rows

    setup['static_numeric_cols'] = []
    setup['lap_numeric_cols'] = []
    setup['static_category_cols'] = []
    setup['lap_category_cols'] = []
    for column in data.pre_race_cols:
        if column in DROPPED_COLS:
            continue
        race_level = is_race_level(train_rows, column)
        if column in CATEGORY_COLS and race_level:
            setup['static_category_cols'].append(column)
        elif column in CATEGORY_COLS:
            setup['lap_category_cols'].append(column)
        elif race_level:
            setup['static_numeric_cols'].append(column)
        else:
            setup['lap_numeric_cols'].append(column)

    print("Race-level numbers:   ", setup['static_numeric_cols'])
    print("Lap-level numbers:    ", setup['lap_numeric_cols'])
    print("Race-level categories:", setup['static_category_cols'])
    print("Lap-level categories: ", setup['lap_category_cols'])

    setup['category_codes'] = {}
    for column in CATEGORY_COLS:
        codes = {}
        for value in sorted(train_rows[column].unique()):
            codes[value] = len(codes) + 1
        setup['category_codes'][column] = codes

    setup['feature_means'] = train_rows[data.pre_race_cols].mean()
    feature_stds = train_rows[data.pre_race_cols].std()
    # a column that never changes would divide by zero
    feature_stds[feature_stds == 0] = 1
    setup['feature_stds'] = feature_stds

    # the safety car columns are only in laps_v1.csv, from 2018 on
    flags = pd.read_csv(data_path, usecols=LAP_KEY + NEUTRAL_FLAGS, low_memory=False)
    for column in NEUTRAL_FLAGS:
        flags[column] = pd.to_numeric(flags[column], errors='coerce').fillna(0)
    assert not flags.duplicated(LAP_KEY).any(), "laps_v1.csv has a repeated lap"
    setup['flags'] = flags

    train_weights = lap_weights(setup, train_rows)
    print("Training laps with weight 0 (safety car, VSC, red flag):", int((train_weights == 0).sum()))

    # 'stacked' learns from XGBoost errors on seasons that XGBoost didn't see
    live_xgb = xgb.XGBRegressor()
    live_xgb.load_model(xgb_model_dir + '/universal_xgb.json')
    setup['live_xgb'] = live_xgb

    is_even = (train_rows['year'] % 2 == 0).to_numpy()
    even_xgb = train_xgboost(train_rows[is_even], val_rows, data.pre_race_cols, data.target)
    odd_xgb = train_xgboost(train_rows[~is_even], val_rows, data.pre_race_cols, data.target)
    out_of_fold_ms = np.zeros(len(train_rows))
    out_of_fold_ms[is_even] = xgb_lap_times(setup, odd_xgb, train_rows[is_even])
    out_of_fold_ms[~is_even] = xgb_lap_times(setup, even_xgb, train_rows[~is_even])

    train_base_ms = {'direct': train_rows[BASELINE].to_numpy(), 'stacked': out_of_fold_ms}
    val_weights = lap_weights(setup, val_rows)

    setup['prepared_train'] = {}
    setup['prepared_val'] = {}
    for variant in VARIANTS:
        prepared = prepare_inputs(setup, train_rows, train_base_ms[variant])
        add_targets(prepared, train_rows, data.target, train_weights)
        setup['prepared_train'][variant] = prepared

        prepared = prepare_inputs(setup, val_rows, scoring_base_ms(setup, variant, val_rows))
        add_targets(prepared, val_rows, data.target, val_weights)
        setup['prepared_val'][variant] = prepared

    print("Training races:", len(setup['prepared_train']['direct']['sequences']),
          " 2024 races:", len(setup['prepared_val']['direct']['sequences']))
    return setup


# ---------------------------------------------------------------- batches

def make_batch(setup, prepared, sequence_numbers, hide_ids):
    """
    Race-level inputs once per race (from its first lap) and lap-level inputs padded to
    the longest race. With hide_ids, UNKNOWN_ID_SHARE of circuit, driver and team ids
    become 'unknown', so that embedding gets trained for rookies and new teams.
    """
    sequences = []
    first_laps = []
    lengths = []
    for number in sequence_numbers:
        positions = prepared['sequences'][number]
        sequences.append(positions)
        first_laps.append(positions[0])
        lengths.append(len(positions))
    longest = max(lengths)

    lap_numeric = np.zeros((len(sequences), longest, len(setup['lap_numeric_cols'])), dtype=np.float32)
    lap_categories = np.zeros((len(sequences), longest, len(setup['lap_category_cols'])), dtype=np.int64)
    for number in range(len(sequences)):
        positions = sequences[number]
        lap_numeric[number, :len(positions)] = prepared['lap_numeric'][positions]
        lap_categories[number, :len(positions)] = prepared['lap_categories'][positions]

    static_categories = prepared['static_categories'][first_laps].copy()
    if hide_ids:
        hidden = np.random.rand(static_categories.shape[0], static_categories.shape[1]) < UNKNOWN_ID_SHARE
        static_categories[hidden] = 0

    batch = {}
    batch['sequences'] = sequences
    batch['lengths'] = torch.tensor(lengths)
    batch['static_numeric'] = torch.from_numpy(prepared['static_numeric'][first_laps])
    batch['static_categories'] = torch.from_numpy(static_categories)
    batch['lap_numeric'] = torch.from_numpy(lap_numeric)
    batch['lap_categories'] = torch.from_numpy(lap_categories)
    return batch


# ---------------------------------------------------------------- the networks

def build_embeddings(setup, columns):
    """One learned embedding per category column, with code 0 for 'unknown'."""
    embeddings = nn.ModuleList()
    for column in columns:
        embeddings.append(nn.Embedding(len(setup['category_codes'][column]) + 1, EMBEDDING_SIZE))
    return embeddings


def static_input_size(setup):
    return len(setup['static_numeric_cols']) + EMBEDDING_SIZE * len(setup['static_category_cols'])


def lap_input_size(setup, context_size):
    return len(setup['lap_numeric_cols']) + EMBEDDING_SIZE * len(setup['lap_category_cols']) + context_size


def embed_inputs(network, batch):
    """
    The race context (race-level inputs through one layer) and every lap's inputs with
    the context added. Used by every network, which each define static_embeddings,
    lap_embeddings and context_layer.
    """
    static_parts = [batch['static_numeric']]
    for number in range(len(network.static_embeddings)):
        static_parts.append(network.static_embeddings[number](batch['static_categories'][:, number]))
    context = torch.tanh(network.context_layer(torch.cat(static_parts, dim=1)))

    race_count = context.shape[0]
    longest = batch['lap_numeric'].shape[1]
    lap_parts = [batch['lap_numeric']]
    for number in range(len(network.lap_embeddings)):
        lap_parts.append(network.lap_embeddings[number](batch['lap_categories'][:, :, number]))
    lap_parts.append(context.unsqueeze(1).expand(race_count, longest, context.shape[1]))
    laps = torch.cat(lap_parts, dim=2)
    return context, laps


class LapTimeLSTMv2(nn.Module):
    """
    The LSTM from lstm_v2.ipynb. The race context sets the starting state of a two-way
    LSTM. Layer names match the saved models in backend/src/model/universal_lstm_v2/.
    Settings: hidden_size, layers, dropout.
    """

    def __init__(self, setup, settings):
        super().__init__()
        hidden_size = settings['hidden_size']
        self.layers = settings['layers']
        self.hidden_size = hidden_size

        self.static_embeddings = build_embeddings(setup, setup['static_category_cols'])
        self.lap_embeddings = build_embeddings(setup, setup['lap_category_cols'])
        self.context_layer = nn.Linear(static_input_size(setup), hidden_size)
        # a starting hidden state and cell state for every layer in both directions
        self.start_layer = nn.Linear(hidden_size, 2 * self.layers * 2 * hidden_size)

        between_layers = 0.0
        if self.layers > 1:
            between_layers = settings['dropout']
        self.lstm = nn.LSTM(lap_input_size(setup, hidden_size), hidden_size, num_layers=self.layers,
                            batch_first=True, bidirectional=True, dropout=between_layers)
        self.dropout = nn.Dropout(settings['dropout'])
        self.output = nn.Linear(2 * hidden_size, 1)

    def forward(self, batch):
        context, laps = embed_inputs(self, batch)
        race_count = laps.shape[0]
        longest = laps.shape[1]

        start = torch.tanh(self.start_layer(context))
        start = start.view(race_count, 2, self.layers * 2, self.hidden_size)
        start_hidden = start[:, 0].transpose(0, 1).contiguous()
        start_cell = start[:, 1].transpose(0, 1).contiguous()

        # packing means reading backwards never starts in the padding
        packed = nn.utils.rnn.pack_padded_sequence(laps, batch['lengths'], batch_first=True, enforce_sorted=False)
        states, _ = self.lstm(packed, (start_hidden, start_cell))
        states, _ = nn.utils.rnn.pad_packed_sequence(states, batch_first=True, total_length=longest)
        return self.output(self.dropout(states)).squeeze(-1)


class LapTimeTCN(nn.Module):
    """
    A temporal convolutional network. Each block is a convolution over the laps around a
    lap, with the gap between them (dilation) doubling per block, added back to its input.
    It looks at laps before and after, which is fine because every input is known before
    the race. Settings: channels, blocks, kernel_size, dropout.
    """

    def __init__(self, setup, settings):
        super().__init__()
        channels = settings['channels']
        kernel_size = settings['kernel_size']

        self.static_embeddings = build_embeddings(setup, setup['static_category_cols'])
        self.lap_embeddings = build_embeddings(setup, setup['lap_category_cols'])
        self.context_layer = nn.Linear(static_input_size(setup), channels)
        self.input_layer = nn.Conv1d(lap_input_size(setup, channels), channels, kernel_size=1)

        self.blocks = nn.ModuleList()
        for block in range(settings['blocks']):
            dilation = 2 ** block
            # padding that keeps every lap in place, so lap i's output stays at lap i
            padding = (kernel_size - 1) // 2 * dilation
            self.blocks.append(nn.Conv1d(channels, channels, kernel_size, dilation=dilation, padding=padding))
        self.dropout = nn.Dropout(settings['dropout'])
        self.output = nn.Linear(channels, 1)

    def forward(self, batch):
        context, laps = embed_inputs(self, batch)
        longest = laps.shape[1]
        real_laps = torch.arange(longest).unsqueeze(0) < batch['lengths'].unsqueeze(1)
        # convolutions would read the padding, so it is set back to zero after every step
        mask = real_laps.float().unsqueeze(1)

        states = self.input_layer(laps.transpose(1, 2)) * mask
        for block in self.blocks:
            states = states + self.dropout(torch.relu(block(states)))
            states = states * mask
        return self.output(states.transpose(1, 2)).squeeze(-1)


class GatedResidualNetwork(nn.Module):
    """
    The TFT's building block: two small layers (with an optional context added in), a gate
    that can switch the result off, then added back to the input and normalised.
    """

    def __init__(self, input_size, hidden_size, output_size, dropout, context_size=0):
        super().__init__()
        self.skip = None
        if input_size != output_size:
            self.skip = nn.Linear(input_size, output_size)
        self.first = nn.Linear(input_size, hidden_size)
        self.context = None
        if context_size > 0:
            self.context = nn.Linear(context_size, hidden_size, bias=False)
        self.second = nn.Linear(hidden_size, hidden_size)
        self.dropout = nn.Dropout(dropout)
        self.gate = nn.Linear(hidden_size, output_size * 2)
        self.norm = nn.LayerNorm(output_size)

    def forward(self, inputs, context=None):
        residual = inputs
        if self.skip is not None:
            residual = self.skip(inputs)
        hidden = self.first(inputs)
        if self.context is not None:
            hidden = hidden + self.context(context)
        hidden = nn.functional.elu(hidden)
        hidden = self.dropout(self.second(hidden))
        gated = nn.functional.glu(self.gate(hidden), dim=-1)
        return self.norm(residual + gated)


class GateAddNorm(nn.Module):
    """A gate on a layer's output, added to an earlier layer's output and normalised."""

    def __init__(self, size, dropout):
        super().__init__()
        self.dropout = nn.Dropout(dropout)
        self.gate = nn.Linear(size, size * 2)
        self.norm = nn.LayerNorm(size)

    def forward(self, inputs, residual):
        gated = nn.functional.glu(self.gate(self.dropout(inputs)), dim=-1)
        return self.norm(residual + gated)


class VariableSelection(nn.Module):
    """
    Learns a weight for every input (they add up to 1), passes each input through its own
    small network, and returns their weighted sum plus the weights, which show what the
    model relies on.
    """

    def __init__(self, variable_count, hidden_size, dropout, context_size):
        super().__init__()
        self.weights_network = GatedResidualNetwork(variable_count * hidden_size, hidden_size, variable_count,
                                                    dropout, context_size)
        self.variable_networks = nn.ModuleList()
        for number in range(variable_count):
            self.variable_networks.append(GatedResidualNetwork(hidden_size, hidden_size, hidden_size, dropout))

    def forward(self, variables, context):
        flat = variables.flatten(start_dim=-2)
        weights = torch.softmax(self.weights_network(flat, context), dim=-1)

        transformed = []
        for number in range(len(self.variable_networks)):
            transformed.append(self.variable_networks[number](variables[..., number, :]))
        transformed = torch.stack(transformed, dim=-2)

        selected = (weights.unsqueeze(-1) * transformed).sum(dim=-2)
        return selected, weights


class LapTimeTFT(nn.Module):
    """
    A Temporal Fusion Transformer, written out in plain PyTorch. Every input becomes a
    hidden_size vector; variable selection weighs the race-level inputs and then the lap
    inputs; four race contexts steer the lap selection, start the LSTM, and enrich every
    lap; self-attention lets each lap look at every other lap of the race; gated residual
    layers join the steps. Every input is known before the race, so the LSTM reads both ways
    and attention looks at later laps too. Settings: hidden_size, heads, dropout.
    """

    def __init__(self, setup, settings):
        super().__init__()
        hidden_size = settings['hidden_size']
        dropout = settings['dropout']
        self.hidden_size = hidden_size

        self.static_numeric_layers = nn.ModuleList()
        for column in setup['static_numeric_cols']:
            self.static_numeric_layers.append(nn.Linear(1, hidden_size))
        self.static_category_layers = nn.ModuleList()
        for column in setup['static_category_cols']:
            self.static_category_layers.append(nn.Embedding(len(setup['category_codes'][column]) + 1, hidden_size))
        self.lap_numeric_layers = nn.ModuleList()
        for column in setup['lap_numeric_cols']:
            self.lap_numeric_layers.append(nn.Linear(1, hidden_size))
        self.lap_category_layers = nn.ModuleList()
        for column in setup['lap_category_cols']:
            self.lap_category_layers.append(nn.Embedding(len(setup['category_codes'][column]) + 1, hidden_size))

        static_count = len(setup['static_numeric_cols']) + len(setup['static_category_cols'])
        lap_count = len(setup['lap_numeric_cols']) + len(setup['lap_category_cols'])
        self.static_selection = VariableSelection(static_count, hidden_size, dropout, 0)
        # the four race contexts: lap selection, enrichment, LSTM hidden state, LSTM cell state
        self.static_contexts = nn.ModuleList()
        for number in range(4):
            self.static_contexts.append(GatedResidualNetwork(hidden_size, hidden_size, hidden_size, dropout))
        self.lap_selection = VariableSelection(lap_count, hidden_size, dropout, hidden_size)

        # half the size each way, so both directions together are hidden_size again
        self.lstm = nn.LSTM(hidden_size, hidden_size // 2, batch_first=True, bidirectional=True)
        self.lstm_gate = GateAddNorm(hidden_size, dropout)
        self.enrichment = GatedResidualNetwork(hidden_size, hidden_size, hidden_size, dropout, hidden_size)
        self.attention = nn.MultiheadAttention(hidden_size, settings['heads'], dropout=dropout, batch_first=True)
        self.attention_gate = GateAddNorm(hidden_size, dropout)
        self.position_network = GatedResidualNetwork(hidden_size, hidden_size, hidden_size, dropout)
        self.output_gate = GateAddNorm(hidden_size, 0.0)
        self.output = nn.Linear(hidden_size, 1)

        self.last_static_weights = None
        self.last_lap_weights = None

    def forward(self, batch):
        static_variables = []
        for number in range(len(self.static_numeric_layers)):
            static_variables.append(self.static_numeric_layers[number](batch['static_numeric'][:, number:number + 1]))
        for number in range(len(self.static_category_layers)):
            static_variables.append(self.static_category_layers[number](batch['static_categories'][:, number]))
        static, static_weights = self.static_selection(torch.stack(static_variables, dim=1), None)

        selection_context = self.static_contexts[0](static)
        enrichment_context = self.static_contexts[1](static)
        start_hidden = self.static_contexts[2](static)
        start_cell = self.static_contexts[3](static)

        lap_variables = []
        for number in range(len(self.lap_numeric_layers)):
            lap_variables.append(self.lap_numeric_layers[number](batch['lap_numeric'][:, :, number:number + 1]))
        for number in range(len(self.lap_category_layers)):
            lap_variables.append(self.lap_category_layers[number](batch['lap_categories'][:, :, number]))
        laps, lap_weights = self.lap_selection(torch.stack(lap_variables, dim=2), selection_context.unsqueeze(1))

        # each direction starts from its half of the race context
        half = self.hidden_size // 2
        start_hidden = torch.stack([start_hidden[:, :half], start_hidden[:, half:]], dim=0).contiguous()
        start_cell = torch.stack([start_cell[:, :half], start_cell[:, half:]], dim=0).contiguous()

        longest = laps.shape[1]
        # packing means reading backwards never starts in the padding
        packed = nn.utils.rnn.pack_padded_sequence(laps, batch['lengths'], batch_first=True, enforce_sorted=False)
        states, _ = self.lstm(packed, (start_hidden, start_cell))
        states, _ = nn.utils.rnn.pad_packed_sequence(states, batch_first=True, total_length=longest)
        states = self.lstm_gate(states, laps)

        enriched = self.enrichment(states, enrichment_context.unsqueeze(1))
        padding = torch.arange(longest).unsqueeze(0) >= batch['lengths'].unsqueeze(1)
        attended, _ = self.attention(enriched, enriched, enriched, key_padding_mask=padding, need_weights=False)
        attended = self.attention_gate(attended, enriched)

        outputs = self.position_network(attended)
        outputs = self.output_gate(outputs, states)

        self.last_static_weights = static_weights.detach()
        self.last_lap_weights = lap_weights.detach()
        return self.output(outputs).squeeze(-1)


def build_network(setup, settings):
    if settings['network'] == 'lstm':
        return LapTimeLSTMv2(setup, settings)
    if settings['network'] == 'tcn':
        return LapTimeTCN(setup, settings)
    if settings['network'] == 'tft':
        return LapTimeTFT(setup, settings)
    raise ValueError("Unknown network: " + str(settings['network']))


# ---------------------------------------------------------------- loss, prediction, training

def loss_function(predicted, batch, prepared, race_loss_weight):
    """
    Huber loss per lap, so a few very slow laps don't dominate, plus race_loss_weight times
    each race's average lap error squared, so the whole race adds up. Weighted by season.
    """
    targets = pad_values(batch['sequences'], prepared['targets'])
    weights = pad_values(batch['sequences'], prepared['lap_weights'])
    real_laps = pad_values(batch['sequences'], prepared['ones'])
    first_laps = []
    for positions in batch['sequences']:
        first_laps.append(positions[0])
    recency = torch.from_numpy(prepared['recency'][first_laps])

    lap_errors = nn.functional.huber_loss(predicted, targets, reduction='none', delta=HUBER_DELTA_S)
    weights = weights * recency.unsqueeze(1)
    lap_loss = (weights * lap_errors).sum() / weights.sum()

    average_lap_error = (real_laps * (predicted - targets)).sum(dim=1) / batch['lengths']
    race_loss = (recency * average_lap_error ** 2).sum() / recency.sum()
    return lap_loss + race_loss_weight * race_loss


def predict_ms(setup, models, prepared):
    """The average lap time (ms) of every model in the list, in row order."""
    predicted_s = np.zeros(len(prepared['base_ms']))
    for model in models:
        model.eval()
        with torch.no_grad():
            for start in range(0, len(prepared['sequences']), BATCH_SIZE):
                numbers = range(start, min(start + BATCH_SIZE, len(prepared['sequences'])))
                batch = make_batch(setup, prepared, numbers, False)
                outputs = model(batch).numpy()
                for number in range(len(batch['sequences'])):
                    positions = batch['sequences'][number]
                    predicted_s[positions] = predicted_s[positions] + outputs[number, :len(positions)]
    predicted_s = predicted_s / len(models)
    return predicted_s * 1000 + prepared['base_ms']


def validation_race_mae(setup, models, variant):
    """2024 race-time error (s), from race_time_errors(), the function that scores 2025 and 2026."""
    val_rows = setup['val_rows']
    simulated = val_rows[RACE_KEY + ['lap', 'lap_time_ms']].copy()
    simulated['predicted_ms'] = predict_ms(setup, models, setup['prepared_val'][variant])
    errors = race_time_errors(simulated, setup['data'].race_results)
    return errors['abs_error_s'].mean()


def train_model(setup, settings, variant, seed, max_epochs, show_epochs):
    """
    One training run. AdamW with weight decay; the learning rate halves when the 2024
    race-time error stalls for 2 epochs; training stops after PATIENCE epochs without
    improvement and keeps the best epoch. Returns the model and its 2024 race-time error.
    """
    torch.manual_seed(seed)
    np.random.seed(seed)
    prepared = setup['prepared_train'][variant]

    model = build_network(setup, settings)
    optimizer = torch.optim.AdamW(model.parameters(), lr=settings['learning_rate'], weight_decay=WEIGHT_DECAY)
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(optimizer, factor=0.5, patience=2)

    best_mae = None
    best_epoch = 0
    best_state = None
    for epoch in range(1, max_epochs + 1):
        model.train()
        order = np.random.permutation(len(prepared['sequences']))
        for start in range(0, len(order), BATCH_SIZE):
            batch = make_batch(setup, prepared, order[start:start + BATCH_SIZE], True)
            optimizer.zero_grad()
            loss = loss_function(model(batch), batch, prepared, settings['race_loss_weight'])
            loss.backward()
            # sequence models can get very large gradients on long races
            nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()

        race_mae = validation_race_mae(setup, [model], variant)
        scheduler.step(race_mae)
        if show_epochs:
            print("  epoch", epoch, "2024 race time MAE:", round(race_mae, 1), "s")

        if best_mae is None or race_mae < best_mae:
            best_mae = race_mae
            best_epoch = epoch
            best_state = copy.deepcopy(model.state_dict())
        if epoch - best_epoch >= PATIENCE:
            break

    model.load_state_dict(best_state)
    print("Seed", seed, variant, "best epoch", best_epoch, "2024 race time MAE", round(best_mae, 1), "s")
    return model, best_mae


# ---------------------------------------------------------------- tuning

def suggest_settings(trial, network):
    """The settings Optuna searches, for each kind of network."""
    settings = {'network': network}
    if network == 'lstm':
        settings['hidden_size'] = trial.suggest_categorical('hidden_size', [32, 64, 128])
        settings['layers'] = trial.suggest_int('layers', 1, 2)
    if network == 'tcn':
        settings['channels'] = trial.suggest_categorical('channels', [32, 64, 128])
        settings['blocks'] = trial.suggest_int('blocks', 3, 6)
        settings['kernel_size'] = trial.suggest_categorical('kernel_size', [3, 5])
    if network == 'tft':
        settings['hidden_size'] = trial.suggest_categorical('hidden_size', [32, 64, 128])
        settings['heads'] = trial.suggest_categorical('heads', [1, 2, 4])
    settings['dropout'] = trial.suggest_float('dropout', 0.0, 0.3)
    settings['learning_rate'] = trial.suggest_float('learning_rate', 0.0003, 0.003, log=True)
    settings['race_loss_weight'] = trial.suggest_float('race_loss_weight', 0.0, 2.0)
    return settings


def tune(setup, starting_settings, trials, max_epochs):
    """
    Optuna search on the 'direct' variant's 2024 race-time error. The starting settings
    run first, as trial 0, so the table shows how far tuning moved from them.
    Returns the study; trials_table() turns it into a table.
    """
    network = starting_settings['network']

    def objective(trial):
        settings = suggest_settings(trial, network)
        model, race_mae = train_model(setup, settings, 'direct', 0, max_epochs, False)
        return race_mae

    starting_values = {}
    for name in starting_settings:
        if name != 'network':
            starting_values[name] = starting_settings[name]

    optuna.logging.set_verbosity(optuna.logging.WARNING)
    study = optuna.create_study(direction='minimize', sampler=optuna.samplers.TPESampler(seed=0))
    study.enqueue_trial(starting_values)
    study.optimize(objective, n_trials=trials)
    return study


def trials_table(study):
    """One row per trial: its settings and its 2024 race-time error, best first."""
    rows = []
    for trial in study.trials:
        row = {'trial': trial.number, 'race_time_mae_2024_s': trial.value}
        for name in trial.params:
            row[name] = trial.params[name]
        rows.append(row)
    return pd.DataFrame(rows).sort_values('race_time_mae_2024_s').reset_index(drop=True)


def best_settings(study, network):
    settings = dict(study.best_params)
    settings['network'] = network
    return settings


# ---------------------------------------------------------------- final models

def train_ensemble(setup, settings, seeds, max_epochs, variants=VARIANTS):
    """For each variant, one model per seed. Returns {variant: [models]}."""
    ensembles = {}
    for variant in variants:
        models = []
        for seed in seeds:
            model, race_mae = train_model(setup, settings, variant, seed, max_epochs, True)
            models.append(model)
        ensembles[variant] = models
        print(variant, "ensemble 2024 race time MAE:", round(validation_race_mae(setup, models, variant), 1), "s")
    return ensembles


def variable_weights(setup, models, prepared):
    """
    TFT only: the average weight variable selection gives each input, over every race
    (race-level inputs) or every real lap (lap-level inputs), for all the models in the list.
    """
    static_names = setup['static_numeric_cols'] + setup['static_category_cols']
    lap_names = setup['lap_numeric_cols'] + setup['lap_category_cols']
    static_total = np.zeros(len(static_names))
    lap_total = np.zeros(len(lap_names))
    race_count = 0
    lap_count = 0

    for model in models:
        model.eval()
        with torch.no_grad():
            for start in range(0, len(prepared['sequences']), BATCH_SIZE):
                numbers = range(start, min(start + BATCH_SIZE, len(prepared['sequences'])))
                batch = make_batch(setup, prepared, numbers, False)
                model(batch)
                static_total = static_total + model.last_static_weights.sum(dim=0).numpy()
                race_count = race_count + len(batch['sequences'])
                for number in range(len(batch['sequences'])):
                    length = len(batch['sequences'][number])
                    lap_total = lap_total + model.last_lap_weights[number, :length].sum(dim=0).numpy()
                    lap_count = lap_count + length

    rows = []
    for number in range(len(static_names)):
        rows.append({'input': static_names[number], 'level': 'race', 'weight': static_total[number] / race_count})
    for number in range(len(lap_names)):
        rows.append({'input': lap_names[number], 'level': 'lap', 'weight': lap_total[number] / lap_count})
    table = pd.DataFrame(rows)
    return table.sort_values(['level', 'weight'], ascending=[False, False]).reset_index(drop=True)


def lap_time_function(setup, models, variant):
    """A function from feature rows to lap times (ms), for evaluate_new_model()."""
    def lap_times(rows):
        rows = rows.reset_index(drop=True)
        prepared = prepare_inputs(setup, rows, scoring_base_ms(setup, variant, rows))
        return predict_ms(setup, models, prepared)
    return lap_times


def load_models(setup, settings, paths):
    """Saved weights back into networks built from the same settings."""
    models = []
    for path in paths:
        model = build_network(setup, settings)
        model.load_state_dict(torch.load(path))
        models.append(model)
    return models


def save_ensembles(setup, ensembles, settings, seeds, model_dir, name):
    """One weights file per variant and seed, plus a config to rebuild the networks."""
    for variant in ensembles:
        for number in range(len(seeds)):
            path = model_dir + '/' + name + '_' + variant + '_seed' + str(seeds[number]) + '.pt'
            torch.save(ensembles[variant][number].state_dict(), path)

    numeric_cols = setup['static_numeric_cols'] + setup['lap_numeric_cols']
    config = {
        'settings': settings,
        'variants': {'direct': 'output + ' + BASELINE, 'stacked': 'output + universal_xgb prediction'},
        'target': '(lap_time_ms - base) / 1000',
        'seeds': seeds,
        'static_numeric_cols': setup['static_numeric_cols'],
        'lap_numeric_cols': setup['lap_numeric_cols'],
        'static_category_cols': setup['static_category_cols'],
        'lap_category_cols': setup['lap_category_cols'],
        'category_codes': setup['category_codes'],
        'feature_means': setup['feature_means'][numeric_cols].to_dict(),
        'feature_stds': setup['feature_stds'][numeric_cols].to_dict(),
        'embedding_size': EMBEDDING_SIZE,
    }
    joblib.dump(config, model_dir + '/' + name + '_config.pkl')
    print("Saved to", model_dir)
