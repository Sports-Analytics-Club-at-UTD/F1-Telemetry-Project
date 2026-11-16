"""Convert trusted TrackSense race replay caches to Zstandard Parquet."""

import argparse
import json
import pickle
import re
import sys
from pathlib import Path
from tempfile import NamedTemporaryFile

import pyarrow as pa
import pyarrow.parquet as pq


ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend/src"))
from replay_parquet import METADATA_KEY, decode_frame

RACE_CACHE = re.compile(r"\d{4}_R\d+_R\.pkl")
FRAMES_PER_GROUP = 2048

TELEMETRY = pa.struct([
    *[(name, pa.float64()) for name in (
        "x", "y", "speed", "throttle", "brake", "dist", "finish_time_seconds", "gap_to_leader_m",
    )],
    *[(name, pa.int32()) for name in ("gear", "drs", "lap", "tyre", "pit_stops", "grid_position", "position")],
    *[(name, pa.string()) for name in ("color", "abbrev", "team", "compound")],
    *[(name, pa.bool_()) for name in ("pitting", "out", "finished")],
])
TELEMETRY_KEYS = frozenset(field.name for field in TELEMETRY)
SCHEMA = pa.schema([
    ("frame_index", pa.int64()),
    ("time", pa.float64()),
    ("frame_state", pa.string()),
    ("drivers", pa.list_(pa.struct([
        ("driver_id", pa.string()),
        ("telemetry", TELEMETRY),
        ("field_overrides", pa.string()),
    ]))),
])


def encode_json(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def encode_drivers(drivers):
    for number, telemetry in drivers.items():
        overrides = None
        if telemetry.keys() != TELEMETRY_KEYS:
            overrides = encode_json({
                "absent": sorted(TELEMETRY_KEYS - telemetry.keys()),
                "extra": {key: telemetry[key] for key in telemetry.keys() - TELEMETRY_KEYS},
            })
        yield {"driver_id": number, "telemetry": telemetry, "field_overrides": overrides}


def frame_groups(frames, schema):
    for start in range(0, len(frames), FRAMES_PER_GROUP):
        rows = []
        for index in range(start, min(start + FRAMES_PER_GROUP, len(frames))):
            frame = frames[index]
            rows.append({
                "frame_index": index,
                "time": frame["time"],
                "frame_state": encode_json({key: value for key, value in frame.items() if key not in ("time", "drivers")}),
                "drivers": list(encode_drivers(frame["drivers"])),
            })
        yield pa.Table.from_pylist(rows, schema=schema)


def convert(source, destination):
    print(f"Reading {source.name}", flush=True)
    with source.open("rb") as stream:
        cache = pickle.load(stream)
    frames = cache.pop("frames")
    if not frames:
        raise ValueError("Replay cache contains no frames")
    metadata = encode_json(cache).encode("utf-8")
    schema = SCHEMA.with_metadata({METADATA_KEY: metadata})

    destination.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=destination.parent, suffix=".tmp", delete=False) as temp:
        pending = Path(temp.name)
    try:
        print(f"Writing {len(frames):,} frames with Zstandard", flush=True)
        with pq.ParquetWriter(pending, schema, compression="zstd", compression_level=3, write_page_checksum=True) as writer:
            for batch in frame_groups(frames, schema):
                writer.write_table(batch)

        print("Reading back every row group", flush=True)
        with pq.ParquetFile(pending, page_checksum_verification=True) as parquet:
            if parquet.metadata.num_rows != len(frames) or parquet.schema_arrow.metadata[METADATA_KEY] != metadata:
                raise ValueError("The Parquet replay metadata differs from the source")
            for group, expected in enumerate(frame_groups(frames, schema)):
                actual = parquet.read_row_group(group)
                if not actual.equals(expected):
                    raise ValueError(f"Converted values differ in row group {group}")
            for index in {0, len(frames) // 2, len(frames) - 1}:
                group, offset = divmod(index, FRAMES_PER_GROUP)
                row = parquet.read_row_group(group).slice(offset, 1).to_pylist()[0]
                if decode_frame(row) != frames[index]:
                    raise ValueError(f"Replay frame {index} failed to round-trip")
        pending.replace(destination)
    finally:
        pending.unlink(missing_ok=True)

    before, after = source.stat().st_size, destination.stat().st_size
    print(f"Verified {destination} | {before / 2**20:,.2f} MiB -> {after / 2**20:,.2f} MiB ({1 - after / before:.1%} smaller)", flush=True)
    return before, after


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", nargs="?", type=Path, default=ROOT / "data/race_cache", help="One race cache or a folder of *_R.pkl race caches")
    parser.add_argument("--output", type=Path, default=ROOT / "data/race_parquet", help="Folder for converted .parquet files")
    args = parser.parse_args()
    source = args.source.resolve()
    if source.is_file() and RACE_CACHE.fullmatch(source.name):
        root, inputs = source.parent, [source]
    else:
        root = source
        inputs = sorted(path for path in root.rglob("*.pkl") if RACE_CACHE.fullmatch(path.name)) if root.is_dir() else []
    if not inputs:
        parser.error(f"No TrackSense race caches found at {source}")

    total_before = total_after = converted = 0
    for path in inputs:
        try:
            before, after = convert(path, args.output / path.relative_to(root).with_suffix(".parquet"))
        except (OSError, ValueError, TypeError, KeyError, pickle.UnpicklingError, EOFError) as error:
            print(f"Failed {path}: {error}", file=sys.stderr, flush=True)
            continue
        total_before += before
        total_after += after
        converted += 1
    print(f"Verified {converted}/{len(inputs)} race caches | {total_before / 2**20:,.2f} MiB -> {total_after / 2**20:,.2f} MiB", flush=True)
    return int(converted != len(inputs))


if __name__ == "__main__":
    sys.exit(main())
