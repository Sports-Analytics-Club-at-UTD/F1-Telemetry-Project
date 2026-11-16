import json
from bisect import bisect_right
from itertools import accumulate
from threading import Lock

import pyarrow.parquet as pq


METADATA_KEY = b"tracksense.replay.v1"


def decode_frame(row):
    drivers = {}
    for car in row["drivers"]:
        telemetry = dict(car["telemetry"])
        if car["field_overrides"] is not None:
            overrides = json.loads(car["field_overrides"])
            for key in overrides["absent"]:
                telemetry.pop(key)
            telemetry.update(overrides["extra"])
        drivers[car["driver_id"]] = telemetry
    return {"time": row["time"], **json.loads(row["frame_state"]), "drivers": drivers}


class ParquetFrames:
    """Read individual frames without expanding the full race in memory."""

    def __init__(self, path):
        self._file = pq.ParquetFile(path, page_checksum_verification=True)
        try:
            self.metadata = json.loads(self._file.schema_arrow.metadata[METADATA_KEY])
            footer = self._file.metadata
            self._group_ends = list(accumulate(footer.row_group(i).num_rows for i in range(footer.num_row_groups)))
            self._size = footer.num_rows
            if not self._size:
                raise ValueError("Parquet cache contains no replay frames")
        except Exception:
            self._file.close()
            raise
        self._lock = Lock()
        self._cached_group = None
        self._cached_table = None

    def __len__(self):
        return self._size

    def __getitem__(self, index):
        if index < 0:
            index += len(self)
        if not 0 <= index < len(self):
            raise IndexError(index)
        group = bisect_right(self._group_ends, index)
        start = self._group_ends[group - 1] if group else 0
        with self._lock:
            if self._cached_group != group:
                self._cached_table = self._file.read_row_group(group)
                self._cached_group = group
            row = self._cached_table.slice(index - start, 1).to_pylist()[0]
        return decode_frame(row)

    def __iter__(self):
        for table in self.iter_row_groups():
            for row in table.to_pylist():
                yield decode_frame(row)

    def iter_row_groups(self, columns=None):
        for group in range(len(self._group_ends)):
            with self._lock:
                table = self._file.read_row_group(group, columns=columns)
            yield table
