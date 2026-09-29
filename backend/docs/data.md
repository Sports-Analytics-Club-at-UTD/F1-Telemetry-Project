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
