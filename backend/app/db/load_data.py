"""Create the database tables and bulk load the CSVs from backend/data.

Run from the backend folder:

    python -m app.db.load_data

This is safe to re-run. Existing rows are cleared with TRUNCATE before each
load, so running it again gives you a fresh copy of the data.
"""

import csv
import time
from pathlib import Path

from sqlalchemy import text

from app.db.models import Base
from app.db.session import engine

DATA_DIR = Path(__file__).resolve().parents[2] / "data"

# Parents before children so foreign keys are satisfied during the load.
LOAD_ORDER = [
    "seasons",
    "circuits",
    "constructors",
    "drivers",
    "status",
    "races",
    "results",
    "sprint_results",
    "qualifying",
    "constructor_results",
    "driver_standings",
    "constructor_standings",
    "lap_times",
    "pit_stops",
]

# CSV headers that differ from the database column names.
COLUMN_RENAMES = {
    "status": {"statusId": "status_id"},
}


def read_header(csv_path: Path, table: str) -> list[str]:
    with csv_path.open(newline="", encoding="utf-8") as f:
        header = next(csv.reader(f))
    renames = COLUMN_RENAMES.get(table, {})
    return [renames.get(col, col) for col in header]


def load_table(cursor, table: str) -> None:
    csv_path = DATA_DIR / f"{table}.csv"
    columns = ", ".join(read_header(csv_path, table))
    copy_sql = (
        f"COPY {table} ({columns}) FROM STDIN "
        r"WITH (FORMAT csv, HEADER true, NULL '\N')"
    )

    start = time.perf_counter()
    with csv_path.open("rb") as f, cursor.copy(copy_sql) as copy:
        while chunk := f.read(1024 * 1024):
            copy.write(chunk)
    elapsed = time.perf_counter() - start

    print(f"  {table:<24} {cursor.rowcount:>8,} rows  ({elapsed:.1f}s)")


def main() -> None:
    print("Creating tables...")
    Base.metadata.create_all(engine)

    raw_conn = engine.raw_connection()
    try:
        with raw_conn.cursor() as cursor:
            tables = ", ".join(LOAD_ORDER)
            cursor.execute(f"TRUNCATE {tables} CASCADE")

            print(f"Loading CSVs from {DATA_DIR}")
            for table in LOAD_ORDER:
                load_table(cursor, table)

        raw_conn.commit()
    except Exception:
        raw_conn.rollback()
        raise
    finally:
        raw_conn.close()

    with engine.connect() as conn:
        races = conn.execute(text("SELECT COUNT(*) FROM races")).scalar_one()
    print(f"Done. {races:,} races in the database.")


if __name__ == "__main__":
    main()
