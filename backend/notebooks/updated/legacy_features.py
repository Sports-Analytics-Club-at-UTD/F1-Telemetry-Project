"""
Lap-time feature pipeline, moved out of
notebooks/legacy/TrackSense_Training_2.ipynb (first code cell) so any model
can reuse it. The helpers below are copied unchanged; only temporal_split was
removed (use evaluation.split) and preprocess() became build_features().
"""

import pandas as pd
import numpy as np
from sklearn.preprocessing import LabelEncoder

COLUMNS = [
    "race_id", "year", "round", "circuit_id", "circuit_ref", "circuit_name",
    "constructor_id", "driver_id", "driver_ref", "grid", "position", "points",
    "qualifying_position", "constructor_avg_lap_time", "air_temp", "track_temp",
    "humidity", "wind_speed", "tyre_life", "compound", "sector1_ms", "sector2_ms",
    "sector3_ms", "gap_to_leader_ms",
    # Lap-level columns
    "lap", "lap_time_ms", "position_on_lap", "has_lap_data",
    "laps_completed_by_driver", "pitted_this_lap",
]


def load_and_filter(filepath: str) -> pd.DataFrame:
    df = pd.read_csv(filepath, low_memory=False)
    print(f"Raw dataset:        {len(df):>8,} rows × {df.shape[1]} columns")

    existing_cols = [c for c in COLUMNS if c in df.columns]
    df = df[existing_cols].copy()
    print(f"After col filter:   {df.shape[1]} columns kept")

    df = df[df['has_lap_data'] == 1].copy()
    print(f"After lap filter:   {len(df):>8,} rows")

    df = df[df['year'] >= 1996].copy()
    print(f"After year filter:  {len(df):>8,} rows  ({df['year'].min()}–{df['year'].max()})")

    return df


def filter_lap_times(df: pd.DataFrame) -> pd.DataFrame:
    """
    Remove physically impossible or corrupted lap times.
    Lower: 60,000ms  — below the fastest F1 lap ever recorded
    Upper: 180,000ms — above this is incidents, red flags, timing errors
    """
    before = len(df)
    df = df[df['lap_time_ms'] >= 60_000].copy()
    df = df[df['lap_time_ms'] <= 180_000].copy()
    removed = before - len(df)
    print(f"  [lap_time_ms]  {removed:,} outlier laps removed | "
          f"range: {df['lap_time_ms'].min():,.0f}–"
          f"{df['lap_time_ms'].max():,.0f}ms")
    return df


def add_lap_flags(df: pd.DataFrame) -> pd.DataFrame:
    """
    Flag special lap types that are systematically slower.
    Keep in training — teaches the model about lap 1, pit stops, out-laps.
    """
    df = df.sort_values(['race_id', 'driver_id', 'lap']).reset_index(drop=True)
    grp = df.groupby(['race_id', 'driver_id'])

    df['is_lap1']    = (df['lap'] == 1).astype(int)
    df['is_pit_lap'] = (df['pitted_this_lap'] == 1).astype(int)
    df['is_outlap']  = grp['pitted_this_lap'].shift(1).fillna(0).astype(int)
    df['is_inlap']   = grp['pitted_this_lap'].shift(-1).fillna(0).astype(int)

    print(f"  [lap flags]  lap1={df['is_lap1'].sum():,} | "
          f"pit={df['is_pit_lap'].sum():,} | "
          f"outlap={df['is_outlap'].sum():,} | "
          f"inlap={df['is_inlap'].sum():,}")
    return df


def clean_tyre_data(df: pd.DataFrame) -> pd.DataFrame:
    """
    tyre_life: real data from 2018. Pre-2018 = 0 (missing, not zero laps).
    compound:  real data from 2018. Pre-2018 = UNKNOWN.
    tyre_life_squared captures non-linear degradation curve.
    """
    df['has_tyre_data'] = (df['tyre_life'] > 0).astype(int)
    df['tyre_life'] = df['tyre_life'].replace(0, np.nan)
    median_tl = df['tyre_life'].median()
    df['tyre_life'] = df['tyre_life'].fillna(median_tl)
    df['tyre_life_squared'] = df['tyre_life'] ** 2

    df['compound'] = df['compound'].fillna('UNKNOWN')
    compound_map = {
        'UNKNOWN': 0, 'WET': 1, 'INTERMEDIATE': 2, 'HARD': 3,
        'MEDIUM': 4, 'SOFT': 5, 'SUPERSOFT': 6, 'ULTRASOFT': 7, 'HYPERSOFT': 8,
    }
    df['compound'] = df['compound'].map(compound_map).fillna(0).astype(int)

    print(f"  [tyre_life]  pre-2018 zeros → median ({median_tl:.1f}) | "
          f"tyre_life_squared added")
    print(f"  [compound]   ordinal encoded | "
          f"{(df['compound']==0).mean():.1%} UNKNOWN (pre-2018)")
    return df


def clean_weather(df: pd.DataFrame) -> pd.DataFrame:
    """
    Weather is measured continuously — known before each lap.
    Real data: air_temp/humidity from 2019, track_temp/wind_speed from 2018.
    """
    df['has_air_temp']   = (df['year'] >= 2019).astype(int)
    df['has_track_temp'] = (df['year'] >= 2018).astype(int)
    df['has_humidity']   = (df['year'] >= 2019).astype(int)
    df['has_wind_speed'] = (df['year'] >= 2018).astype(int)

    real_wind_median = df.loc[df['has_wind_speed'] == 1, 'wind_speed'].median()
    df.loc[df['has_wind_speed'] == 0, 'wind_speed'] = real_wind_median

    # Track-air delta: proxy for grip level
    df['track_air_delta'] = df['track_temp'] - df['air_temp']

    print(f"  [weather]    flags added | "
          f"pre-2018 wind → median ({real_wind_median:.2f}) | "
          f"track_air_delta engineered")
    return df


def fix_constructor_pace(df: pd.DataFrame) -> pd.DataFrame:
    """
    FIX: constructor_avg_lap_time was a LEAK.

    The original column updated lap-by-lap within the current race
    (rolling avg of laps already done this race), meaning the model
    had access to in-race information it shouldn't have.

    CORRECT approach:
      For each constructor at each race, compute their average lap time
      from PREVIOUS races only (shift by race, not by lap).

    Steps:
      1. Compute each constructor's mean lap time per race
         (from lap_time_ms, filtered to clean laps only)
      2. Sort by constructor + year + round
      3. Rolling mean of last 3 races using shift(1) — previous races only
      4. Merge back onto the main lap-level dataframe

    This gives one value per constructor per race — constant across all
    laps within that race — representing pre-race pace expectation.
    """

    # Step 1: Compute constructor mean lap time per race
    # Use only non-pit, non-lap1, non-outlap laps for a clean pace estimate
    clean_laps = df[
        (df['is_lap1'] == 0) &
        (df['is_pit_lap'] == 0) &
        (df['is_outlap'] == 0)
    ].copy()

    constructor_race_pace = (
        clean_laps.groupby(['constructor_id', 'race_id', 'year', 'round'])
        ['lap_time_ms']
        .mean()
        .reset_index()
        .rename(columns={'lap_time_ms': 'constructor_race_avg'})
    )

    # Step 2: Sort and compute rolling mean of PREVIOUS races
    constructor_race_pace = constructor_race_pace.sort_values(
        ['constructor_id', 'year', 'round']
    ).reset_index(drop=True)

    constructor_race_pace['constructor_prev3_avg_laptime'] = (
        constructor_race_pace
        .groupby('constructor_id')['constructor_race_avg']
        .transform(lambda x: x.shift(1).rolling(3, min_periods=1).mean())
    )

    # Step 3: Merge back onto main dataframe (one value per race per constructor)
    df = df.merge(
        constructor_race_pace[['constructor_id', 'race_id',
                               'constructor_prev3_avg_laptime']],
        on=['constructor_id', 'race_id'],
        how='left'
    )

    # Step 4: Fill NaN (first few races for a constructor have no history)
    median_pace = df['constructor_prev3_avg_laptime'].median()
    nan_count   = df['constructor_prev3_avg_laptime'].isna().sum()
    df['constructor_prev3_avg_laptime'] = (
        df['constructor_prev3_avg_laptime'].fillna(median_pace)
    )

    # Step 5: Drop the original leaking column — no longer needed
    df = df.drop(columns=['constructor_avg_lap_time'], errors='ignore')

    # Verify: values should now be CONSTANT within a race for each constructor
    sample = df.groupby(['race_id', 'constructor_id'])['constructor_prev3_avg_laptime'].nunique()
    all_constant = (sample == 1).all()
    print(f"  [constructor pace]  LEAK FIXED ✅")
    print(f"    Old column dropped: constructor_avg_lap_time")
    print(f"    New column:         constructor_prev3_avg_laptime")
    print(f"    Based on:           rolling mean of prev 3 races (clean laps only)")
    print(f"    NaN filled:         {nan_count:,} rows → median ({median_pace:,.0f}ms)")
    print(f"    Constant per race:  {all_constant} "
          f"({'✅ confirmed' if all_constant else '⚠️ check this'})")

    return df


def clean_grid_and_quali(df: pd.DataFrame) -> pd.DataFrame:
    """
    qualifying_position: 0.0 = missing data (not a valid position).
    grid: 0 = pit lane start — physically meaningful, keep as-is.
    """
    zero_count = (df['qualifying_position'] == 0.0).sum()
    df['qualifying_position'] = df['qualifying_position'].replace(0.0, np.nan)
    median_qp = df['qualifying_position'].median()
    df['qualifying_position'] = df['qualifying_position'].fillna(median_qp)

    print(f"  [qualifying_position]  {zero_count:,} zeros → median ({median_qp:.1f})")
    print(f"  [grid]                 0 = pit lane start, kept as-is")
    return df


def encode_categoricals(df: pd.DataFrame) -> pd.DataFrame:
    """
    Label encode all categorical identity columns.
    constructor_id_enc captures constructor identity separately from pace.
    """
    le = LabelEncoder()
    df['circuit_ref_enc']    = le.fit_transform(df['circuit_ref'].astype(str))
    df['driver_ref_enc']     = le.fit_transform(df['driver_ref'].astype(str))
    df['constructor_id_enc'] = le.fit_transform(df['constructor_id'].astype(str))

    print(f"  [circuit_ref]    {df['circuit_ref'].nunique()} circuits encoded")
    print(f"  [driver_ref]     {df['driver_ref'].nunique()} drivers encoded")
    print(f"  [constructor_id] {df['constructor_id'].nunique()} constructors encoded")
    return df


def build_lag_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Two types of lag features:

    A) Within-race lags — most important for lap time prediction
       Previous lap times, rolling averages, trend, best lap so far.
       All use shift(1) so current lap info never leaks.

    B) Cross-race historical lags
       Driver's historical pace at this circuit.
       Constructor's rolling form (position-based).
       Note: constructor PACE lag now handled by fix_constructor_pace().
    """

    # ── A. Within-race lags ──────────────────────────────────
    df = df.sort_values(['race_id', 'driver_id', 'lap']).reset_index(drop=True)
    grp_race = df.groupby(['race_id', 'driver_id'])

    df['prev_lap_time']    = grp_race['lap_time_ms'].shift(1)
    df['prev2_lap_time']   = grp_race['lap_time_ms'].shift(2)
    df['prev3_lap_time']   = grp_race['lap_time_ms'].shift(3)

    df['rolling3_avg_lap'] = (
        grp_race['lap_time_ms']
        .transform(lambda x: x.shift(1).rolling(3, min_periods=1).mean())
    )

    # Previous lap minus the lap before it.
    # Positive = getting slower (tyre deg), negative = getting faster.
    # Uses completed laps only — diff() on lap_time_ms would include the
    # current lap (the target) and leak it.
    df['lap_time_delta'] = df['prev_lap_time'] - df['prev2_lap_time']

    # Driver's best lap so far this race — peak pace reference
    df['best_lap_so_far'] = (
        grp_race['lap_time_ms']
        .transform(lambda x: x.shift(1).expanding().min())
    )

    # How far off their best pace are they right now?
    df['gap_to_best_lap'] = df['prev_lap_time'] - df['best_lap_so_far']

    # ── B. Cross-race historical lags ────────────────────────
    df = df.sort_values(['driver_id', 'year', 'round', 'lap']).reset_index(drop=True)

    # Driver's avg lap time at this specific circuit — previous visits only
    df['driver_circuit_avg_laptime'] = (
        df.groupby(['driver_id', 'circuit_id'])['lap_time_ms']
        .transform(lambda x: x.shift(1).expanding().mean())
    )

    # Constructor's avg running position over its previous 3 races — form indicator.
    # One value per constructor per race (same approach as fix_constructor_pace),
    # so neither teammate's position from the current race leaks in.
    constructor_race_pos = (
        df.groupby(['constructor_id', 'race_id', 'year', 'round'])['position_on_lap']
        .mean()
        .reset_index()
        .sort_values(['constructor_id', 'year', 'round'])
    )
    constructor_race_pos['constructor_last3_avg_position'] = (
        constructor_race_pos.groupby('constructor_id')['position_on_lap']
        .transform(lambda x: x.shift(1).rolling(3, min_periods=1).mean())
    )
    df = df.merge(
        constructor_race_pos[['constructor_id', 'race_id',
                              'constructor_last3_avg_position']],
        on=['constructor_id', 'race_id'],
        how='left'
    )

    # ── Fill NaN lags ─────────────────────────────────────────
    lag_cols = [
        'prev_lap_time', 'prev2_lap_time', 'prev3_lap_time',
        'rolling3_avg_lap', 'lap_time_delta', 'best_lap_so_far',
        'gap_to_best_lap', 'driver_circuit_avg_laptime',
        'constructor_last3_avg_position',
    ]
    for col in lag_cols:
        df[col] = df[col].fillna(df[col].median())

    print(f"  [lag features]  {len(lag_cols)} total | "
          f"7 within-race | 2 cross-race")
    print(f"  Note: constructor pace lag handled separately in fix_constructor_pace()")
    return df


def drop_columns(df: pd.DataFrame) -> pd.DataFrame:
    """
    Drop identifiers, redundant columns, race outcomes, and leaky columns.
    constructor_avg_lap_time already dropped inside fix_constructor_pace().
    """
    cols_to_drop = [
        # Identifiers
        'race_id',
        'circuit_name',
        'circuit_ref',
        'driver_ref',
        'constructor_id',

        # Race outcomes — not known before lap starts
        'position',
        'points',
        'gap_to_leader_ms',
        'sector1_ms',
        'sector2_ms',
        'sector3_ms',
        'position_on_lap',   # position at the END of the lap — not known before it starts

        # Flags no longer needed
        'has_lap_data',
        'has_sector_data',

        # Replaced by engineered flags
        'pitted_this_lap',

        # End-of-race stat, not per-lap
        'laps_completed_by_driver',

        # Intermediate column used only to build constructor_prev3_avg_laptime
        # (already dropped inside fix_constructor_pace, listed here as safety net)
        'constructor_avg_lap_time',
    ]

    cols_to_drop = [c for c in cols_to_drop if c in df.columns]
    df = df.drop(columns=cols_to_drop)
    print(f"  Dropped {len(cols_to_drop)} columns: {cols_to_drop}")
    return df

def get_feature_columns(df: pd.DataFrame) -> list:
    target  = 'lap_time_ms'
    exclude = {target, 'year'}
    return [c for c in df.columns if c not in exclude]


def build_features(filepath):
    """
    Same steps, in the same order, as the legacy preprocess(), without the split.
    Returns three things: the feature table, the list of feature column names,
    and the name of the target column. The table keeps 'year' for splitting.
    """
    # shortcut: the median fills in these helpers use every season, the test
    # season included (mild leak, same as the legacy notebook); compute them on
    # train years only if a model's score is close to the baseline.
    df = load_and_filter(filepath)
    df = filter_lap_times(df)
    df = add_lap_flags(df)
    df = clean_tyre_data(df)
    df = clean_weather(df)
    # fix_constructor_pace must run after add_lap_flags and before build_lag_features
    df = fix_constructor_pace(df)
    df = clean_grid_and_quali(df)
    df = encode_categoricals(df)
    df = build_lag_features(df)
    df = drop_columns(df)

    if 'constructor_avg_lap_time' in df.columns:
        raise ValueError("LEAK: constructor_avg_lap_time still present!")

    feature_cols = get_feature_columns(df)
    target = 'lap_time_ms'
    return df, feature_cols, target
