"""SQLAlchemy table definitions, one class per CSV in backend/data.

Column names match the CSV headers so the files can be loaded with COPY.
The only exception is status.csv, whose `statusId` header is stored as `status_id`.
"""

import datetime as dt

from sqlalchemy import Date, Float, ForeignKey, Integer, String, Text, Time
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


# ══════════════════════════════════════════════════════
# LOOKUP TABLES
# ══════════════════════════════════════════════════════

class Season(Base):
    __tablename__ = "seasons"

    year: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    url: Mapped[str | None] = mapped_column(Text)


class Circuit(Base):
    __tablename__ = "circuits"

    circuit_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    circuit_ref: Mapped[str] = mapped_column(String(50), unique=True)
    circuit_name: Mapped[str] = mapped_column(String(100))
    location: Mapped[str | None] = mapped_column(String(100))
    country: Mapped[str | None] = mapped_column(String(100))
    lat: Mapped[float | None] = mapped_column(Float)
    lng: Mapped[float | None] = mapped_column(Float)
    alt: Mapped[int | None] = mapped_column(Integer)
    url: Mapped[str | None] = mapped_column(Text)


class Constructor(Base):
    __tablename__ = "constructors"

    constructor_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    constructor_ref: Mapped[str] = mapped_column(String(50), unique=True)
    constructor_name: Mapped[str] = mapped_column(String(100))
    nationality: Mapped[str | None] = mapped_column(String(50))
    url: Mapped[str | None] = mapped_column(Text)


class Driver(Base):
    __tablename__ = "drivers"

    driver_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    driver_ref: Mapped[str] = mapped_column(String(50), unique=True)
    driver_number: Mapped[int | None] = mapped_column(Integer)
    driver_code: Mapped[str | None] = mapped_column(String(3))
    driver_forename: Mapped[str] = mapped_column(String(50))
    driver_surname: Mapped[str] = mapped_column(String(50))
    birth_date: Mapped[dt.date | None] = mapped_column(Date)
    nationality: Mapped[str | None] = mapped_column(String(50))
    url: Mapped[str | None] = mapped_column(Text)


class Status(Base):
    __tablename__ = "status"

    status_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    status: Mapped[str] = mapped_column(String(50))


# ══════════════════════════════════════════════════════
# RACE CALENDAR
# ══════════════════════════════════════════════════════

class Race(Base):
    __tablename__ = "races"

    race_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    year: Mapped[int] = mapped_column(ForeignKey("seasons.year"), index=True)
    round: Mapped[int] = mapped_column(Integer)
    circuit_id: Mapped[int] = mapped_column(ForeignKey("circuits.circuit_id"), index=True)
    race_name: Mapped[str] = mapped_column(String(100))
    date: Mapped[dt.date] = mapped_column(Date)
    time: Mapped[dt.time | None] = mapped_column(Time)
    url: Mapped[str | None] = mapped_column(Text)
    fp1_date: Mapped[dt.date | None] = mapped_column(Date)
    fp1_time: Mapped[dt.time | None] = mapped_column(Time)
    fp2_date: Mapped[dt.date | None] = mapped_column(Date)
    fp2_time: Mapped[dt.time | None] = mapped_column(Time)
    fp3_date: Mapped[dt.date | None] = mapped_column(Date)
    fp3_time: Mapped[dt.time | None] = mapped_column(Time)
    quali_date: Mapped[dt.date | None] = mapped_column(Date)
    quali_time: Mapped[dt.time | None] = mapped_column(Time)
    sprint_date: Mapped[dt.date | None] = mapped_column(Date)
    sprint_time: Mapped[dt.time | None] = mapped_column(Time)


# ══════════════════════════════════════════════════════
# RESULTS PER RACE
# ══════════════════════════════════════════════════════

class Result(Base):
    __tablename__ = "results"

    result_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    race_id: Mapped[int] = mapped_column(ForeignKey("races.race_id"), index=True)
    driver_id: Mapped[int] = mapped_column(ForeignKey("drivers.driver_id"), index=True)
    constructor_id: Mapped[int] = mapped_column(ForeignKey("constructors.constructor_id"), index=True)
    number: Mapped[int | None] = mapped_column(Integer)
    grid: Mapped[int | None] = mapped_column(Integer)
    position: Mapped[int | None] = mapped_column(Integer)
    position_text: Mapped[str] = mapped_column(String(5))
    position_order: Mapped[int] = mapped_column(Integer)
    points: Mapped[float] = mapped_column(Float)
    laps: Mapped[int] = mapped_column(Integer)
    time: Mapped[str | None] = mapped_column(String(20))
    race_time_ms: Mapped[int | None] = mapped_column(Integer)
    fastest_lap: Mapped[int | None] = mapped_column(Integer)
    rank: Mapped[int | None] = mapped_column(Integer)
    fastest_lap_time: Mapped[str | None] = mapped_column(String(20))
    fastest_lap_speed: Mapped[float | None] = mapped_column(Float)
    status_id: Mapped[int] = mapped_column(ForeignKey("status.status_id"))


class SprintResult(Base):
    __tablename__ = "sprint_results"

    result_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    race_id: Mapped[int] = mapped_column(ForeignKey("races.race_id"), index=True)
    driver_id: Mapped[int] = mapped_column(ForeignKey("drivers.driver_id"), index=True)
    constructor_id: Mapped[int] = mapped_column(ForeignKey("constructors.constructor_id"))
    number: Mapped[int | None] = mapped_column(Integer)
    sprint_grid: Mapped[int | None] = mapped_column(Integer)
    sprint_position: Mapped[int | None] = mapped_column(Integer)
    position_text: Mapped[str] = mapped_column(String(5))
    position_order: Mapped[int] = mapped_column(Integer)
    sprint_points: Mapped[float] = mapped_column(Float)
    laps: Mapped[int] = mapped_column(Integer)
    time: Mapped[str | None] = mapped_column(String(20))
    sprint_ms: Mapped[int | None] = mapped_column(Integer)
    fastest_lap: Mapped[int | None] = mapped_column(Integer)
    fastest_lap_time: Mapped[str | None] = mapped_column(String(20))
    status_id: Mapped[int] = mapped_column(ForeignKey("status.status_id"))
    rank: Mapped[int | None] = mapped_column(Integer)


class Qualifying(Base):
    __tablename__ = "qualifying"

    qualify_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    race_id: Mapped[int] = mapped_column(ForeignKey("races.race_id"), index=True)
    driver_id: Mapped[int] = mapped_column(ForeignKey("drivers.driver_id"), index=True)
    constructor_id: Mapped[int] = mapped_column(ForeignKey("constructors.constructor_id"))
    number: Mapped[int | None] = mapped_column(Integer)
    position: Mapped[int | None] = mapped_column(Integer)
    q1: Mapped[str | None] = mapped_column(String(20))
    q2: Mapped[str | None] = mapped_column(String(20))
    q3: Mapped[str | None] = mapped_column(String(20))


class ConstructorResult(Base):
    __tablename__ = "constructor_results"

    constructor_results_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    race_id: Mapped[int] = mapped_column(ForeignKey("races.race_id"), index=True)
    constructor_id: Mapped[int] = mapped_column(ForeignKey("constructors.constructor_id"), index=True)
    points: Mapped[float] = mapped_column(Float)
    status: Mapped[str | None] = mapped_column(String(10))


# ══════════════════════════════════════════════════════
# CHAMPIONSHIP STANDINGS
# ══════════════════════════════════════════════════════

class DriverStanding(Base):
    __tablename__ = "driver_standings"

    driver_standings_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    race_id: Mapped[int] = mapped_column(ForeignKey("races.race_id"), index=True)
    driver_id: Mapped[int] = mapped_column(ForeignKey("drivers.driver_id"), index=True)
    points: Mapped[float] = mapped_column(Float)
    position: Mapped[int | None] = mapped_column(Integer)
    position_text: Mapped[str] = mapped_column(String(5))
    wins: Mapped[int] = mapped_column(Integer)


class ConstructorStanding(Base):
    __tablename__ = "constructor_standings"

    constructor_standings_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    race_id: Mapped[int] = mapped_column(ForeignKey("races.race_id"), index=True)
    constructor_id: Mapped[int] = mapped_column(ForeignKey("constructors.constructor_id"), index=True)
    points: Mapped[float] = mapped_column(Float)
    position: Mapped[int | None] = mapped_column(Integer)
    position_text: Mapped[str] = mapped_column(String(5))
    wins: Mapped[int] = mapped_column(Integer)


# ══════════════════════════════════════════════════════
# LAP LEVEL DATA
# ══════════════════════════════════════════════════════

class LapTime(Base):
    __tablename__ = "lap_times"

    race_id: Mapped[int] = mapped_column(ForeignKey("races.race_id"), primary_key=True)
    driver_id: Mapped[int] = mapped_column(ForeignKey("drivers.driver_id"), primary_key=True, index=True)
    lap: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    position_on_lap: Mapped[int | None] = mapped_column(Integer)
    lap_time_string: Mapped[str | None] = mapped_column(String(20))
    lap_time_ms: Mapped[int | None] = mapped_column(Integer)


class PitStop(Base):
    __tablename__ = "pit_stops"

    race_id: Mapped[int] = mapped_column(ForeignKey("races.race_id"), primary_key=True)
    driver_id: Mapped[int] = mapped_column(ForeignKey("drivers.driver_id"), primary_key=True, index=True)
    stop: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    lap: Mapped[int] = mapped_column(Integer)
    pit_time: Mapped[dt.time | None] = mapped_column(Time)
    # Text, not a number: long stops are written as "1:09.764"
    duration: Mapped[str | None] = mapped_column(String(20))
    pit_ms: Mapped[int | None] = mapped_column(Integer)
