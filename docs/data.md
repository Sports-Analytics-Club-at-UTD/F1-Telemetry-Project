circuits.csv

- Includes data for all of the different racing venues
- Holds data such as track name, city, country, latitude/longitude, and altitude

constructor_results.csv

- Includes the points each constructor (team) scored in each race
- Holds data such as race_id, constructor_id, points, and status
- Links to races.csv and constructors.csv

constructor_standings.csv

- Includes each constructor's championship standing after every race
- Holds data such as race_id, constructor_id, running points total, championship position, and wins
- Links to races.csv and constructors.csv

constructors.csv

- Includes data for every constructor (team) that has entered Formula 1
- Holds data such as constructor_id, team name, nationality, and Wikipedia link

driver_standings.csv

- Includes each driver's championship standing after every race
- Holds data such as race_id, driver_id, running points total, championship position, and wins
- Links to races.csv and drivers.csv

drivers.csv

- Includes data for every driver that has entered Formula 1
- Holds data such as driver_id, first and last name, three letter code (e.g. HAM), car number, birth date, and nationality

f1.csv

- Includes a single flattened table with one row per driver per lap, covering 1996 to 2026
- Holds the race, circuit, driver, constructor, result, lap time, pit stop, qualifying, and sprint data from the other files already joined together
- Also holds extra columns not found in any other file: sector times, reaction time, gap to leader, constructor average lap time, weather (air/track temperature, humidity, wind speed/direction), tyre compound, and tyre life
- Older rows use placeholder values such as UNKNOWN or 0 for the extra columns, so they should be treated with care
- Largest file in the folder (~184 MB, ~618k rows)

f1_missing_races.csv

- The five races that f1.csv is missing (2018 Italian, 2019 Japanese, 2020 Styrian, 2020 Eifel, 2021 Russian GP), race_id 1002, 1026, 1032, 1041 and 1066
- Same columns as f1.csv. Taken once from the older backend/data/f1.csv with `build_lap_dataset.py --extract-missing`; q1_ms to q3_ms come from kaggle qualifying.csv and fp1_best_ms to fp3_best_ms are 0.0 (no time)

laps_v1.csv

- The lap-level dataset for the models (#15): one row per race, driver and lap (key: race_id, driver_id, lap), covering 1996 to 2026 (585 races, 635,315 rows)
- Built by `backend/notebooks/updated/build_lap_dataset.py` from f1.csv plus f1_missing_races.csv, with FastF1 columns added for every race from 2018 on. Rebuild with `python build_lap_dataset.py` (needs F1_USERNAME and F1_PASSWORD in backend/.env; FastF1 results are cached per race in data/.fastf1-cache/laps_extra)
- Every f1.csv column is kept as is, so its placeholders still apply: `\N` for missing, and 0, 0.0 or UNKNOWN for columns that only have data from 2018 on (sectors, tyre compound and life, gap to leader, reaction time, practice times)
- Sorted by year, round, driver_id, lap

Columns from f1.csv

| Column | What it is |
| --- | --- |
| race_id, year, round, race_name | The race |
| circuit_id, circuit_ref, circuit_name, location, country, lat, lng, alt | The circuit and where it is |
| driver_id, driver_ref, driver_code, driver_forename, driver_surname, birth_date | The driver. driver_code is empty before 2005 |
| constructor_id, constructor_ref, constructor_name | The team |
| grid | Starting grid position |
| position, points, laps, race_time_ms, rank, fastest_lap_speed, status | Final race result: finishing position, points, laps completed, total race time, fastest lap rank and speed, and how the race ended (Finished, +1 Lap, Engine, ...). These are known only after the race |
| qualifying_position, q1_ms, q2_ms, q3_ms | Qualifying position and Q1/Q2/Q3 times (0 when no time) |
| fp1_best_ms, fp2_best_ms, fp3_best_ms | Best practice lap times (0.0 when no time, which is every race before 2018) |
| sprint_position, sprint_points, sprint_ms, sprint_grid | Sprint result (0 when there was no sprint) |
| lap | Lap number, starting at 1 |
| lap_time_ms | Lap time in milliseconds. Never 0 or missing |
| position_on_lap | Running position at the end of the lap |
| has_lap_data | Always 1 |
| laps_completed_by_driver | Laps the driver has completed, including this one |
| pitted_this_lap | 1.0 when the driver made a pit stop on this lap, else 0.0 |
| stop, pit_time, duration, pit_ms | The pit stop on this lap: stop number, time of day, stop length in seconds and in ms (0 or `\N` when no stop) |
| constructor_avg_lap_time | The team's average lap time over the whole race (matches 98% of rows; the source doesn't say how the rest were computed). It uses this race's laps, so it is not known before the race: don't use it as a model input (use the previous-races pace from the feature pipeline, `constructor_prev3_avg_laptime`). The older backend/data/f1.csv had the team's average on the same lap instead, which on lap 1 includes the driver's own time |
| gap_to_leader_ms | Gap to the leader at the end of the lap (0 before 2018) |
| sector1_ms, sector2_ms, sector3_ms | Sector times (0.0 before 2018) |
| reaction_time_ms | Start reaction time, only on lap 1 from 2018 on (0 otherwise) |
| air_temp, track_temp, humidity, wind_speed, wind_direction | Weather for the whole race (one value per race) |
| compound, tyre_life | Tyre compound and laps on that set (UNKNOWN and 0 before 2018) |

Columns added from FastF1 (2018 on)

| Column | What it is |
| --- | --- |
| has_fastf1 | 1 when the columns below came from FastF1 for this lap, else 0 |
| stint | Stint number (1 for the first set of tyres, then +1 each stop) |
| track_status | FastF1 track status codes seen during the lap, e.g. 1 or 671 |
| is_safety_car | 1 when the lap had a safety car (code 4) |
| is_vsc | 1 when the lap had a virtual safety car (code 6 or 7) |
| is_red_flag | 1 when the lap had a red flag (code 5) |
| is_yellow | 1 when the lap had a yellow flag (code 2) |
| pit_in_lap | 1 when the driver entered the pit lane at the end of this lap |
| pit_out_lap | 1 when the driver left the pit lane at the start of this lap |
| lap_air_temp, lap_track_temp, lap_humidity, lap_wind_speed | Weather at the end of this lap (nearest FastF1 weather sample) |
| lap_rainfall | 1.0 when it was raining at the end of this lap, else 0.0 |

When has_fastf1 is 0 (races before 2018, races FastF1 failed on, or a lap FastF1 doesn't have), every FastF1 column is empty. The build prints the races that failed at the end. FastF1 has no timing data for the 2018 Italian GP (race_id 1002) or the 2026 Canadian GP (race_id 1173), so they have has_fastf1 = 0 on every lap.

How missing and unusual laps are handled

- Only laps with a recorded time are rows, so a driver's laps run from 1 with no gaps
- Pit laps stay in as normal rows, and their lap_time_ms includes the time lost in the pits. Use pitted_this_lap, or pit_in_lap and pit_out_lap from 2018 on, to find or drop them
- Safety car, VSC and red flag laps also stay in with their slower times. f1.csv has nothing to mark them, so they can only be found from 2018 on, with is_safety_car, is_vsc and is_red_flag
- DNF: a driver's rows stop at the last lap they completed, and status says why they stopped. There are no empty rows for the laps they missed
- For about 0.8% of drivers in a race, the number of lap rows is a lap or so off from laps in the result (mostly retirements before 2015). That comes from the source data and is left as is

lap_times.csv

- Includes the time of every lap completed by every driver in every race
- Holds data such as race_id, driver_id, lap number, position on that lap, lap time as a string, and lap time in milliseconds
- Links to races.csv and drivers.csv

pit_stops.csv

- Includes every pit stop made during a race
- Holds data such as race_id, driver_id, stop number, lap, time of day, and stop duration (seconds and milliseconds)
- Links to races.csv and drivers.csv

qualifying.csv

- Includes the qualifying results for each race
- Holds data such as race_id, driver_id, constructor_id, car number, qualifying position, and Q1/Q2/Q3 lap times
- Links to races.csv, drivers.csv, and constructors.csv

races.csv

- Includes every Grand Prix on the calendar from 1950 to 2026
- Holds data such as race_id, year, round, circuit_id, race name, date/time, and practice, qualifying, and sprint session dates/times
- Links to seasons.csv and circuits.csv, and is the central table most other files point to

results.csv

- Includes the final race result for every driver in every race
- Holds data such as race_id, driver_id, constructor_id, grid position, finishing position, points, laps, race time, fastest lap, and status_id
- Links to races.csv, drivers.csv, constructors.csv, and status.csv

seasons.csv

- Includes every Formula 1 season
- Holds data such as the year and Wikipedia link

sprint_results.csv

- Includes the sprint race result for every driver (sprints started in 2021)
- Holds data such as race_id, driver_id, constructor_id, sprint grid position, sprint finishing position, sprint points, laps, time, and status_id
- Links to races.csv, drivers.csv, constructors.csv, and status.csv

status.csv

- Includes every possible way a driver's race can end
- Holds data such as statusId and a description (e.g. Finished, Disqualified, +1 Lap, Engine)

PostgreSQL notes

- The 14 separate files map directly to relational tables, with races.csv at the center linked through race_id, driver_id, and constructor_id
- f1.csv duplicates the other files, so it is best loaded into a staging table only to pull out its extra columns (sectors, weather, tyres)
- Missing values are written as \N, which can be handled with COPY ... WITH (FORMAT csv, HEADER, NULL '\N')
- status.csv uses statusId while other files use status_id, so it should be renamed for consistent foreign keys
- lap_times needs a composite key of (race_id, driver_id, lap) and pit_stops needs (race_id, driver_id, stop)
- Time columns such as time, q1, q2, q3, and fastest_lap_time are stored as text; q1 to q3 and fastest_lap_time have no millisecond column and would need converting for numeric queries
