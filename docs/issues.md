# F1 Telemetry Project: New Issues and Where to Start

As of 2026-10-21.

The [F1 Telemetry Project board](https://github.com/orgs/Sports-Analytics-Club-at-UTD/projects/3) now has 106 tickets, one column per area. Find your area below, start with its easiest ticket, then pick from that column by priority.

## Start here

Each of these can start today and has no ticket blocking it. Comment on the issue or assign yourself so two people don't pick the same one.

| Column | Easiest ticket | What it involves | Backup |
| --- | --- | --- | --- |
| Frontend | [#101 Dead code and three API setups](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/101) | Delete unused files and the axios dependency, use one API env variable, add `.env.example` | [#104 Accessibility gaps](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/104) |
| Backend | [#76 CORS only allows localhost](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/76) | About 5 lines: read allowed origins from `CORS_ORIGINS`, localhost as default | [#80 Weather endpoint](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/80) |
| Database | [#58 Supabase for dev and prod](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/58) | Create the two Supabase projects and the admin / ingest / readonly roles. Unblocks most Database tickets | [#69 Terms of use for F1TV data](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/69) (research, no code) |
| Models | [#16 Measure drift over a full race](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/16) | One notebook: simulated vs real race time per lap, using the existing models | [#14 Model evaluation setup](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/14) (bigger, but every model ticket needs it) |
| Simulation | [#24 Fix replay speed](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/24) | Small fix in `replay_service.py`: 25 fps and keep the leftover frame fraction. Read the update in the issue first | [#28 Confirm the CAD model license](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/28) (research, no code) |

## Before you start

- **Backend venv is broken.** It uses Python 3.14 with a NumPy built for 3.13, so nothing imports. Recreate your venv on Python 3.12 before any backend or simulation fix, or take [#81](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/81) to fix it for everyone.
- **Notebooks need the CSVs.** `backend/data/f1.csv` is in git LFS: run `git lfs pull`.
- **Don't remove the FastF1 cache.** [#57](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/57) is on hold. The committed 2024 Austria race is the only one the app can replay without F1TV, so keep it until the database can serve races.
- **F1TV data stays with our subscriber.** Only she runs [#56](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/56) and [#64](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/64), on her own machine. Never ask for her login or token, and never put a token in GitHub secrets, a shared `.env` or the database.
- **Parent issues are checklists, not tasks.** [#12](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/12), [#45](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/45), [#55](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/55), [#71](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/71), [#82](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/82), [#97](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/97) and [#105](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/105) group sub-issues. Pick a sub-issue.
- **Check "Depends on" in the issue body.** Many tickets name what has to land first.

## Frontend

Bug fixes are under [#97](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/97), system-design work under [#105](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/105). The replay viewer tickets (#111–#115) are tagged Frontend but live in the Simulation column.

| # | Ticket | Priority |
| --- | --- | --- |
| [#98](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/98) | Replay polls the server ~60 times a second on top of the WebSocket | Urgent |
| [#99](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/99) | Lint fails: 13 errors, 24 warnings | High |
| [#100](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/100) | Fake data shown as if it were real | High |
| [#106](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/106) | Pages read from the API instead of static data | High |
| [#10](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/10) | Frontend revamp (photos, theme, assets) | Medium |
| [#101](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/101) | Dead code and three different API setups | Medium |
| [#102](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/102) | Session picker offers years without data; predictive mode only works for one race | Medium |
| [#104](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/104) | Accessibility gaps | Medium |
| [#107](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/107) | What-If UI runs real simulations | Medium |
| [#110](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/110) | Frontend deployment and CI | Medium |
| [#103](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/103) | 2D race canvas: blurry, redraws everything, cars jump | Low |
| [#108](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/108) | Build the Telemetry page | Low |
| [#109](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/109) | Serve static assets from the CDN | Low |

## Backend

Bug fixes are under [#71](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/71), system-design work under [#82](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/82). Tickets tagged Models or Database here are good picks for those groups too.

| # | Ticket | Tag | Priority |
| --- | --- | --- | --- |
| [#72](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/72) | Loading a race freezes the whole server | Backend | Urgent |
| [#76](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/76) | CORS only allows localhost | Backend | High |
| [#77](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/77) | Unknown drivers, teams and circuits silently become another category | Models | High |
| [#78](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/78) | Predictions use a hard-coded 2026 grid | Models | High |
| [#81](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/81) | Fix backend setup: broken venv and unpinned dependencies | Backend | High |
| [#83](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/83) | Stateless API: move the replay clock to the browser | Backend | High |
| [#84](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/84) | Binary frame chunks for replays | Backend | High |
| [#86](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/86) | API endpoints from the database | Backend | High |
| [#94](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/94) | Align FastF1 data to the track (ingestion) | Database | High |
| [#73](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/73) | Driver insights endpoint never finds a driver | Backend | Medium |
| [#74](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/74) | Track map: no DRS zones, wrong rotation, no outline in qualifying | Backend | Medium |
| [#75](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/75) | Errors leak internals or are silently swallowed | Backend | Medium |
| [#79](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/79) | Race prediction has no pit stops and makes ~1,250 model calls | Models | Medium |
| [#85](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/85) | asyncpg, orjson and multiple Uvicorn workers | Backend | Medium |
| [#87](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/87) | Redis: cache, pub/sub and job queue | Backend | Medium |
| [#88](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/88) | Background workers (ARQ) | Backend | Medium |
| [#89](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/89) | Jobs API for predictions and simulations | Backend | Medium |
| [#91](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/91) | ELO history and recompute job | Models | Medium |
| [#92](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/92) | Tables for the system design | Database | Medium |
| [#96](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/96) | Deployment, CI and monitoring | Backend | Medium |
| [#80](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/80) | Weather endpoint: 200 on unknown circuit and guessed track temperature | Backend | Low |
| [#90](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/90) | Optimal lap computation | Backend | Low |
| [#93](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/93) | Decide: TimescaleDB and PostGIS | Database | Low |
| [#95](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/95) | Model files in object storage | Backend | Low |

## Database

Everything is under [#55](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/55): move historical F1 data from CSVs into Supabase PostgreSQL. Free data comes from the Jolpica API (anyone can run it); paid timing data comes only from the subscriber's machine.

| # | Ticket | Tag | Priority |
| --- | --- | --- | --- |
| [#56](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/56) | Test: load a 2025 race with the F1TV account (subscriber only) | Database | Urgent |
| [#57](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/57) | Stop committing the FastF1 cache (on hold, see above) | Database | High |
| [#58](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/58) | Supabase PostgreSQL for dev and production | Database | High |
| [#59](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/59) | Alembic migrations instead of create_all | Database | High |
| [#60](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/60) | Loading must not wipe the shared database | Database | High |
| [#61](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/61) | Free data from the Jolpica API | Database | High |
| [#62](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/62) | Schema for FastF1-only data | Database | High |
| [#64](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/64) | Paid data download script (runs on the subscriber's machine) | Database | High |
| [#66](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/66) | App reads races from the database instead of FastF1 | Backend | High |
| [#63](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/63) | Telemetry storage in Supabase Storage | Database | Medium |
| [#65](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/65) | Backfill 2018–2026 and keep it updated | Database | Medium |
| [#67](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/67) | Notebooks and models read from the database | Models | Medium |
| [#69](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/69) | Terms of use for data from a personal F1TV subscription | Database | Medium |
| [#68](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/68) | Remove the CSVs from git | Database | Low |
| [#70](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/70) | Document the database | Database | Low |

## Models

Start with [#14](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/14): every model is scored the same way against the [#13](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/13) baseline. The LSTM, TCN and TFT tickets are sub-issues of [#8](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/8). Model bugs #77, #78 and #79 sit in the Backend column.

| # | Ticket | Priority |
| --- | --- | --- |
| [#8](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/8) | Time based models (parent of #17–#19) | Urgent |
| [#14](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/14) | Model evaluation setup | Urgent |
| [#13](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/13) | Universal model | High |
| [#15](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/15) | Lap-level dataset | High |
| [#19](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/19) | TFT model | High |
| [#16](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/16) | Measure drift over a full race | Medium |
| [#17](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/17) | LSTM model | Medium |
| [#18](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/18) | TCN model | Medium |
| [#295](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/295) | One data folder | Medium |
| [#21](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/21) | Win probability | Medium |
| [#20](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/20) | Telemetry features | Low |
| [#22](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/22) | Put the winning model live | Low |
| [#23](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/23) | Whole-field model (stretch) | Low |

## Simulation

Two groups: the 3D replay and physics under [#12](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/12) (plan in [`3d-simulation-architecture.md`](3d-simulation-architecture.md)), and the strategy engine under [#45](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/45). Frontend people: #111–#115 are browser work.

| # | Ticket | Group | Priority |
| --- | --- | --- | --- |
| [#24](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/24) | Fix replay speed: 1x plays at 1.2x | 3D | Urgent |
| [#25](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/25) | Add height (Z) to frames and track edges | 3D | High |
| [#26](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/26) | Shared track files per circuit (glTF + JSON) | 3D | High |
| [#27](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/27) | Prepare the CAD assembly for export | 3D | High |
| [#28](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/28) | Confirm the CAD model license (PERRINN branding) | 3D | High |
| [#32](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/32) | 3D replay scene with react-three-fiber | 3D | High |
| [#33](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/33) | 3D track with elevation, colored by sector | 3D | High |
| [#34](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/34) | Place and orient cars from replay data | 3D | High |
| [#39](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/39) | Physics engine prototype with PyChrono | 3D | High |
| [#111](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/111) | Frame chunk decoder | 3D (browser) | High |
| [#47](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/47) | Fit the lap-time model per compound and circuit | Strategy | High |
| [#48](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/48) | Monte Carlo race simulator | Strategy | High |
| [#29](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/29) | Export the CAD car to glTF for the web | 3D | Medium |
| [#31](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/31) | Car physics parameters and collision shapes from CAD | 3D | Medium |
| [#35](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/35) | Cameras: chase, overview, switch driver | 3D | Medium |
| [#37](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/37) | Driver labels and leaderboard in sync with the 3D view | 3D | Medium |
| [#38](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/38) | 3D checks and 60 FPS with 20 cars | 3D | Medium |
| [#40](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/40) | Single-car physics tuned to real FastF1 laps | 3D | Medium |
| [#41](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/41) | Stream physics runs like a replay | 3D | Medium |
| [#112](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/112) | Ghost cars: GhostSource and GhostManager | 3D (browser) | Medium |
| [#113](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/113) | Delta HUD (gap to ghost) | 3D (browser) | Medium |
| [#114](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/114) | PredictedSource: play simulations and forecasts | 3D (browser) | Medium |
| [#46](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/46) | Derived G-force and telemetry clean-up | Strategy | Medium |
| [#49](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/49) | Traffic and overtaking in the simulator | Strategy | Medium |
| [#50](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/50) | Pit window, undercut/overcut and SC/VSC calls | Strategy | Medium |
| [#51](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/51) | What-if scenarios in the strategy engine | Strategy | Medium |
| [#30](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/30) | Team liveries | 3D | Low |
| [#36](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/36) | Interactive mini map | 3D | Low |
| [#42](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/42) | Multiple cars racing | 3D | Low |
| [#43](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/43) | Collisions | 3D | Low |
| [#44](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/44) | What-if inputs in the 3D simulation | 3D | Low |
| [#115](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/115) | LiveSource: live data over WebSocket | 3D (browser) | Low |
| [#52](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/52) | Simulate future races from model predictions | Strategy | Low |
| [#53](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/53) | Live data ingestion | Strategy | Low |
| [#54](https://github.com/Sports-Analytics-Club-at-UTD/F1-Telemetry-Project/issues/54) | Strategy dashboard and alerts | Strategy | Low |
