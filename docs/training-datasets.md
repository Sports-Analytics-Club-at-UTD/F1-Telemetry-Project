# Training datasets

`backend/scripts/build_training_data.py` turns `backend/data/f1.csv` into four
datasets for training models. This page explains what they are and why they
were built the way they are.

## How to build them

From `backend/`:

```
git lfs pull                              # if f1.csv is only a small pointer file
python scripts/build_training_data.py     # takes about a minute
```

The four CSVs are written to `backend/data/` and are **not committed** (they
are in `.gitignore`). Together they are about 330 MB and can be rebuilt from
`f1.csv` at any time, so storing them would only use up Git LFS space.

## The four datasets

| File | One row per | Years | Rows |
|---|---|---|---|
| `f1_laps_all_years.csv` | driver per lap | 1996–2026 | 618,766 |
| `f1_laps_2018_onward.csv` | driver per lap | 2018–2026 | 192,133 |
| `f1_5min_bins_all_years.csv` | driver per 5 minutes of race time | 1996–2026 | 199,381 |
| `f1_5min_bins_2018_onward.csv` | driver per 5 minutes of race time | 2018–2026 | 61,004 |

## Why the changes were made

### Why there are 2018+ versions

`f1.csv` covers 1996–2026, but tyre, sector and weather data only exists from
2018. Before that, every row has the same fake values: 20 °C air, 25 °C track,
50% humidity, 2 m/s wind, tyre age 0, tyre `UNKNOWN`, and 0 ms sector times.
If a model trains on those, it learns from values that were never measured.
The 2018+ files keep only the seasons where these columns are real (about
98–100% filled in).

The all-years files are kept for models that only need what is complete for
every season: lap times, positions, gap to leader, pit stops, grid and
qualifying.

### Why placeholder values are now blank

In all four files the fake values above are replaced with blanks (NaN). This
matters most in the all-years files, where averaging a fake 20 °C with real
readings would give results that look real but aren't. A blank tells the model
(or you) that the value is unknown. The `\N` text that `f1.csv` uses for
missing values is also turned into a real blank.

### Why no laps were removed

Nothing is filtered out. Slow laps (safety car, red flag, pit stops, lap 1)
are marked with `is_slow_lap = 1` instead of being deleted, so each model can
decide whether to drop them. A lap counts as slow when it is more than 1.25×
the median lap time for that race.

### Why some columns were dropped

| Column | Reason |
|---|---|
| `reaction_time_ms` | Only about 2% filled in, even after 2018 |
| `has_lap_data` | The same value on every row |
| `pit_time`, `duration` | Text copies of information already in `pit_ms` |
| `driver_forename`, `driver_surname`, `driver_ref`, `circuit_ref` | Labels only; `driver_code` and `circuit_name` remain |

### Why the data is time-binned

`f1.csv` has one row per lap, and lap number is a poor clock. A lapped car's
lap 30 happens minutes after the leader's lap 30, so rows with the same lap
number are not the same moment in the race.

Each lap file adds a race clock:

- `elapsed_ms`: race time when the driver finished this lap (the running total of their lap times)
- `lap_start_ms`: race time when the lap started
- `time_bin`: which 5-minute window of the race the lap finished in
- `lap_time_rel_median`: lap time divided by the race's median lap

Every driver starts the race at the same moment, so the same `time_bin` means
the same point in the race for everyone. The binned files group the laps into
one row per driver per window. Each row has the mean, min and max lap time,
mean sector times, position and gap to leader at the start and end of the
window, whether the driver pitted, tyre compound and age at the end, and
average weather. Race-level fields (grid, finishing position, qualifying) are
repeated on every row. Every lap is counted in exactly one window.

### Why 5 minutes

A lap takes about 90 seconds, so a 5-minute window usually holds 3–4 laps.
Because the source data has one row per lap, windows can't be much smaller
than a lap: a 60-second window would often contain no finished lap at all.
To try another width:

```
python scripts/build_training_data.py --bin-seconds 120
```

The width goes into the file name (for example `f1_2min_bins_...`), so
different widths don't overwrite each other.

## Things to watch for when training

- **Split by race, not by row.** Laps and windows from the same race are very
  similar, so a random row split puts near-copies in both train and test.
  Split by `race_id` or by `year`.
- **Tyre names changed in 2019.** 2018 also uses `HYPERSOFT`, `ULTRASOFT`
  and `SUPERSOFT`, which were dropped from 2019, so a 2018 `SOFT` is not the
  same tyre as a 2022 `SOFT`. Map them to one scale before using `compound`
  as a feature.
- **2026 is a partial season** (about 3,000 laps).
- **This is not live car data.** There is no speed, throttle or braking
  within a lap. That would need a source such as FastF1.
