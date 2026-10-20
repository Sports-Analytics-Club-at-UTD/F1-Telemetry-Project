# Simulation Architecture

Plan for the Real-Time F1 Race Strategy Engine and the upgrade of the 2D replay to a 3D simulation. Covers past races, future races, what-if scenarios, real vehicle physics, and collisions.

## Summary

- **The project has two simulation layers, and they need different tools:**
  - **Strategy engine:** a fast lap-time model run 10,000+ times per lap (Monte Carlo). This is the core of the roadmap
  - **3D simulation:** one detailed run with car physics, collisions, and visuals
- **Strategy engine:** Python with NumPy (plus Numba where loops can't be vectorized). A first benchmark already meets the 10,000-race requirement (see [Performance](#performance))
- **3D rendering:** TypeScript in the browser (react-three-fiber / Three.js), using the team's CAD car model and the math in [`2d-to-3d-rendering.pdf`](2d-to-3d-rendering.pdf)
- **3D physics:** an existing C++ engine called from the Python backend, or one of the [Python alternatives](#python-alternatives-to-c)
- **Track:** built once as shared data that both the physics and the renderer load

## Project goals

From the project roadmap (Real-Time F1 Race Strategy Engine):

- Ingest live telemetry (speed, throttle, brake, lateral and longitudinal G-force) and timing data (sector times, lap times, pit lane durations, flag status)
- Model tire degradation per compound (Soft, Medium, Hard, Wet) using lap count, thermal load, and lateral G-force
- Model track evolution (grip rising as rubber goes down, track temperature changes)
- Calculate the time gaps between all drivers and project out-lap gaps
- Run a multi-threaded Monte Carlo simulator with 10,000+ race completions per lap
- Find pit windows, undercut/overcut probabilities, and Safety Car / VSC opportunities
- Show it all on a strategy dashboard (tire life, gap charts, strategy trees, pit windows) with automated alerts

## Two simulation layers

| | Strategy engine | 3D simulation |
|---|---|---|
| Purpose | Decide strategy: pit windows, undercuts, SC calls | Show races and what-ifs; collisions and car behavior |
| Runs per decision | 10,000+ per lap | 1 |
| Detail level | Lap times and gaps | Car position, forces, contact every frame |
| Speed need | Very high throughput | Real-time playback |
| Tools | Python + NumPy / Numba | TypeScript renderer + physics engine |

A full physics engine cannot run 10,000 races per lap, so the strategy engine must use the lap-time model below. The 3D simulation can then play back any race the strategy engine produces, so the two share one frame format.

## How the current 2D simulation works

- The "simulation" is a replay of recorded data, not a physics simulation
- `backend/src/app/services/telemetry_service.py` loads real session data with FastF1
- `backend/src/frames.py` resamples every driver onto a grid of **25 frames per second** of race time. It copies X and Y position but **not height (Z)**
- `backend/src/track.py` builds the track edges by offsetting the centerline sideways by half of `track_width = 220`
- `backend/src/app/services/replay_service.py` advances the frame index, and `backend/src/app/services/stream_service.py` sends each frame to the browser over a WebSocket
- `frontend/src/components/simulation/replay/RaceTrack.tsx` draws everything on a 2D canvas

**Known bug:** `replay_service.tick` is called with `fps=30` (in `backend/src/app/api/replay.py` and `backend/src/app/api/ws.py`), but the frames are 25 per second. Playback at "1×" therefore runs at 1.2× real race speed. This should be fixed before the 3D work, since the 3D display clock depends on it

## Strategy engine

### Lap-time model

The team's base equation:

```
LapTime = β0 + (DegradationRate × LapNumber) + (FuelEffect × FuelRemaining)
```

- **LapTime:** total time for a lap (from telemetry)
- **β0:** base pace for that driver, car, and circuit
- **DegradationRate:** time lost per lap from tire wear, usually 0.02 to 0.1 s/lap at normal pace
- **FuelEffect:** time gained as fuel burns off and the car gets lighter, 0.03 to 0.06 s

Suggested refinements, based on the team's own notes:

- **Use tire age, not lap number.** Degradation resets at each pit stop, so the term should be `DegradationRate × TyreAge` (laps on the current set)
- **Model the three phases of a stint** instead of one straight line:
  - **Warm-up:** the first laps on new tires can be a few tenths faster as the tires come up to temperature
  - **Steady:** degradation is roughly constant in the middle of a stint (for example laps 10 to 40)
  - **Cliff:** degradation speeds up sharply near the end of a tire's life
- **Add track evolution:** a term that makes laps faster as rubber goes down, adjusted by track temperature
- **Fit the numbers from data:** estimate β0, DegradationRate, and FuelEffect per compound and circuit from FastF1 historical laps with a linear regression (NumPy `lstsq` or statsmodels)

A fuller form could look like:

```
LapTime = β0
        + DegradationRate[compound] × TyreAge
        + WarmUp(TyreAge) + Cliff(TyreAge)
        + FuelEffect × FuelRemaining
        - TrackEvolution × LapNumber
        + TempEffect × (TrackTemp - ReferenceTemp)
        + noise
```

Open questions:

- Is the 0.03 to 0.06 s fuel effect per lap or per kg of fuel? The units change the model a lot
- The notes say "Deg changes rapidly during ..." and are cut off. Is this the end-of-stint cliff, high track temperatures, or something else?

### Forces and G-force

- `Force = Mass × Acceleration`; G-force is acceleration divided by 9.81 m/s²
- FastF1 has no G-force channels, so derive them:
  - **Longitudinal G:** change in speed over time
  - **Lateral G:** speed² × track curvature (curvature comes from the X/Y position data)
- FastF1 samples a few times per second, so derived G-force is noisy and needs smoothing. This is part of the roadmap's telemetry clean-up and normalization engine
- Higher lateral G means more tire load, so it feeds into DegradationRate (more wear at high-G circuits and for aggressive drivers)

### Performance

A rough benchmark of the simple lap-time model in plain NumPy (one CPU core, no Numba):

- **10,000 races × 20 drivers × 60 laps: 0.82 s**
- It included degradation, fuel effect, one pit stop, Safety Car laps, and random noise
- It did **not** include traffic and overtaking, which depend on the order of cars each lap and are harder to vectorize. That part is where Numba (or C++) would help
- A real lap takes 80 to 90 s, so there is a large time budget for re-running the simulation every lap

Recommendation: build the strategy engine in Python with NumPy, use Numba for the traffic and overtaking loop, and run across CPU cores. Move only the hot loop to C++ if profiling shows Python can't keep up once the full model is in.

### Data sources

- **Historical races:** FastF1 (already used by the backend)
- **Weather:** FastF1 weather data includes air temperature, track temperature, humidity, pressure, rainfall, wind speed, and wind direction
- **Live races:** official live car telemetry is not public. Options:
  - The F1 live timing feed, which FastF1 can record (`fastf1.livetiming`). It covers timing and a few car-data updates per second, not true high-frequency data. Check the feed's terms of use
  - The official F1 video game's UDP telemetry, a good high-frequency source for building and testing the UDP connector
- **Live data storage:** the roadmap's in-memory ring buffer (fixed-size, millisecond timestamps) fits naturally in the Python backend; `collections.deque` with `maxlen` or a preallocated NumPy array both work

## 3D simulation

### Rendering: TypeScript, not C++

- Going 3D changes how frames are drawn, and drawing runs in the browser
- C++ only runs in the browser if compiled to WebAssembly, which adds a whole toolchain to speed up a step that isn't slow
- About 20 car positions per frame at 30 fps is a tiny workload; the 3D scene is drawn by the graphics card through WebGL
- Use [react-three-fiber](https://github.com/pmndrs/react-three-fiber), the standard way to use Three.js in React, so it fits the Next.js app
- It replaces the canvas drawing in `RaceTrack.tsx`; the WebSocket frame format can stay the same
- Main work: build the track mesh from the inner and outer track edges already computed, load the CAD car model, and add camera controls

### Rendering math (from `2d-to-3d-rendering.pdf`)

The team's rendering note, [`2d-to-3d-rendering.pdf`](2d-to-3d-rendering.pdf), specifies how to turn the existing replay into a 3D picture using the FastF1 positions already loaded. It does not define vehicle physics. Summary:

- **Two clocks:** stored frames stay at 25 Hz; the display runs at 30 or 60 FPS. Race time advances with wall time (`t ← t + Δt_wall × playbackSpeed`), and each displayed frame blends the two nearest stored frames:
  ```
  u = t × 25,  k = floor(u),  α = u − k
  p(t) = (1 − α) p_k + α p_{k+1}
  ```
  Position, speed, throttle, and brake are blended; gear, DRS, lap, and compound stay on frame k. A higher display rate gives smoother motion but no new telemetry
- **Heading** is blended on the direction of travel (the tangent between neighboring frames), not on an angle, because angles wrap around at ±180°
- **Height:** add Z to the same interpolation as X and Y, smooth it like the centerline, and give each track edge the centerline's height. The result is a track with uphill and downhill but a level cross-section, because the public data has no camber (banking)
- **Car orientation:** yaw and pitch come from the direction of travel; roll is held at zero because the data has no roll. Until the CAD model is in, a box stands in for the car
- **Camera:** a perspective camera with a chase mode that follows the car (behind by one track width, slightly above, looking ahead) and is smoothed over about 0.25 s so noise in Z doesn't shake the view
- **Track ribbon:** two triangles per segment between the inner and outer edges, colored by sector like the current 2D view
- **Checks:** the note lists sanity tests, for example a camera looking straight down must reproduce the current 2D map, and α = 0 must place the car exactly on frame k

**Canvas vs. Three.js:** the note's matrices are written so they could run on the existing 2D canvas without a 3D library, and it states that a Three.js scene uses the same math. With the CAD car model, use Three.js (react-three-fiber): the canvas approach works for boxes and the ribbon, but drawing a detailed car mesh 20 times needs the graphics card's depth buffer and lighting. Three.js handles the view and projection matrices itself, so the clock, interpolation, orientation, and chase-camera parts of the note carry over directly

**Outdated paths in the PDF:** it refers to `backend/frames.py`, `backend/track.py`, `frontend/src/components/RaceTrack.tsx`, `frontend/src/f1Replay/F1ReplayRoot.tsx`, and `frontend/src/types/telemetry.ts`. The current locations are `backend/src/frames.py`, `backend/src/track.py`, `frontend/src/components/simulation/replay/RaceTrack.tsx`, `frontend/src/components/simulation/F1ReplayRoot.tsx`, and `frontend/src/lib/telemetry.ts` (the telemetry types)

### The track: shared data

- The physics needs the track surface for grip, elevation, kerbs, and walls (for collisions); the renderer needs the same surface to draw it
- If each side builds its own track, they drift apart and cars drive through walls that are drawn somewhere else
- Generate the track geometry once per circuit from FastF1 position data: centerline, width, elevation, banking, kerbs, barriers
- Python is fine for this step because it runs once per circuit, not every frame
- Save it as files both sides load:
  - glTF for the mesh
  - JSON for metadata such as sector lines and kerb zones
- The physics engine loads it for collision detection, and react-three-fiber loads the same files to draw it
- Height: FastF1 position data includes Z, but `backend/src/frames.py` doesn't pass it through yet, so the track is currently flat. The rendering note above describes how to add it
- No camber: the public data has no banking, so the first version has a level cross-section. Banked corners would need another data source
- Units: confirm the units of X, Y, and Z (FastF1 documents position in tenths of a meter) before the physics engine uses the track, since physics needs real meters

### The car: the team's CAD model

The team has an Onshape assembly ("It comes together") with a full car: body, wings, halo, wheels with tires, and a driver.

**For the 3D view:**

- Export it to glTF. Onshape may export glTF directly (check the export menu); otherwise export STEP, convert in Blender, and export glTF from there
- Reduce the triangle count so 20 cars stay smooth at 30 fps
- Keep the four wheels as separate objects so they can spin and steer
- Build one car and swap colors and textures for each team's livery

**For the physics:**

- **Dimensions:** wheelbase, track width, wheel size, and ride height go straight into the vehicle model
- **Mass and balance:** Onshape's mass properties tool can calculate the center of mass and inertia once materials are assigned to the parts. Use these as starting values and tune them against telemetry
- **Collision shape:** generate a handful of simple convex shapes from the model; the full detailed mesh would be far too slow for collisions

**For aerodynamics (stretch goal):**

- The model could go into a fluid-flow simulation (for example OpenFOAM) to estimate downforce and drag
- A team-built model won't match a real car closely enough to trust those numbers. Estimating downforce and drag from FastF1 speed data (top speeds and cornering speeds) will be more reliable

**Before exporting:**

- Two parts in the assembly show errors in Onshape. Fix them first, or they may be missing from the export
- The assembly also has other instances (names starting "Barr..." and "Boun..."). Check which are part of the car and which should be left out
- Confirm which season the model represents. Car dimensions change with the rules (including a big change in 2026), so the model should match the races being simulated
- The car shows "PERRINN" branding. If it was built from PERRINN's public car model, check that project's license before shipping the model on the site

### Physics: C++ engine

#### Use an existing engine

Vehicle dynamics and collisions are years of work to write from scratch. Candidates:

- **[Project Chrono](https://projectchrono.org/):** C++ engine with a vehicle-dynamics module (tire models, suspension, drivetrain). It also has Python bindings (PyChrono), so the team may not need much custom C++ at first
- **[Jolt Physics](https://github.com/jrouwe/JoltPhysics):** fast C++ collisions with vehicle support; more game-grade than engineering-grade

#### Hook it into the existing backend

- Wrap the C++ with [pybind11](https://github.com/pybind/pybind11) or [nanobind](https://github.com/wjakob/nanobind) so FastAPI calls it like any Python module
- This keeps the current backend instead of running a second server

#### Run scenarios on the server and stream them like a replay

- Have the simulation output frames in the same format the replay uses
- The browser can then show a real past race, a strategy-engine prediction, and a what-if run the same way; the 3D view doesn't need to know which one it's showing

### Python alternatives to C++

Most Python physics libraries are C++ underneath, so the team can get C++ speed without writing or building C++ itself. Options, from least to most custom code:

- **[PyChrono](https://projectchrono.org/pychrono/):** Python bindings for Project Chrono, the same engine recommended above. Same vehicle-dynamics module, no C++ build step. The main trade-off is that some Chrono features and examples are C++-only, and debugging crashes inside the engine is harder from Python
- **[MuJoCo](https://mujoco.org/):** open-source physics engine from Google DeepMind with official Python bindings (`pip install mujoco`). Very good contact and collision physics, built for robotics. It has no ready-made vehicle module, so the car (suspension, tires) has to be modeled by hand
- **[PyBullet](https://pybullet.org/):** Python bindings for the Bullet engine, with collisions and basic vehicle support. Easy to start with, but development has largely stopped, so it's a risk for a long-running project
- **Custom model in NumPy + [Numba](https://numba.pydata.org/):** write a simplified vehicle model (for example a bicycle model with a Pacejka tire curve) and compile the hot loops with Numba to get near-C speed. Full control and easy to read, but collisions have to be written by hand
- **Lap-time simulation without full 3D physics:** this is the strategy engine above. Many what-ifs (tire choice, pit timing, fuel, weather) only need lap times, so full physics can be saved for collisions and close racing

#### C++ vs. Python at a glance

| | C++ engine (Chrono/Jolt) + pybind11 | Python bindings (PyChrono, MuJoCo, PyBullet) | NumPy + Numba custom model |
|---|---|---|---|
| Speed | Fastest | Close to C++ (engine is C++) | Near C for the compiled loops |
| Team skills needed | C++, CMake, binding code | Python only | Python only |
| Build / deploy | Compile per platform, harder CI | `pip install` | `pip install` |
| Vehicle dynamics | Ready-made (Chrono) | Ready-made in PyChrono only | Written by the team |
| Collisions | Ready-made | Ready-made | Written by the team |
| Debugging | Hardest | Medium (errors inside the C++ engine) | Easiest |

## What-if scenarios

Where each scenario the team listed fits:

| Scenario | Strategy engine | 3D simulation | Data source |
|---|---|---|---|
| Tire choice | DegradationRate, warm-up, and cliff per compound | Grip in the tire model | FastF1 laps and compounds |
| Weather (rain) | Switch to Intermediate/Wet curves, grip scaling | Lower tire grip | FastF1 weather (rainfall) |
| Wind speed | Lap-time adjustment per sector (headwind vs. tailwind on straights) | Drag force on the car | FastF1 weather (wind speed and direction) |
| Pit stop times | Pit loss per circuit plus stop-time variation | Car enters and leaves the pit lane | FastF1 pit lane durations |
| Strategy and constructor | Number of stops and compound order; team pace offset in β0 | Shows the result | FastF1, Elo ratings |
| Driver aggression | Faster laps but higher degradation and incident chance | Later braking, more lateral G | Fit per driver from FastF1 |
| Crash | Chance of incident each lap, which triggers SC/VSC | Collision physics | Historical incident rates |
| Debris | SC/VSC chance and puncture chance | Object on track | Historical SC/VSC rates |
| Track and air temperature | TempEffect on degradation and track evolution | Tire grip | FastF1 weather |
| G-force | More lateral G means more tire wear | Comes from the physics directly | Derived from FastF1 speed and position |

## What takes the longest: data

- **Fitting the lap-time model:** degradation, fuel, and temperature effects per compound and circuit from historical data. The strategy engine is only as good as this fit
- **Car parameters for physics:** teams don't publish mass distribution, aero maps, or tire data. Start from the CAD model's mass properties and tune until simulated laps match FastF1 telemetry
- **Future races:** there's no telemetry yet, so the starting grid, pace, and strategy come from the prediction model (Formulytics / Elo), then the strategy engine and 3D simulation race those inputs
- **Collisions:** contact physics is easy with an existing engine, but deciding when drivers would collide needs a model of driver behavior on top. Do this last

## Suggested order

Two tracks that can run in parallel. Each step can ship to the site on its own.

**Strategy engine (the core of the roadmap):**

1. Fit the lap-time model per compound and circuit from FastF1 historical data
2. Build the Monte Carlo simulator and test it on past races: does it predict the real result?
3. Add the pit window optimizer, undercut/overcut calculator, and SC/VSC re-evaluation
4. Add live ingestion (start with F1 game UDP data for testing), the dashboard, and alerts

**3D simulation:**

1. Fix the 1.2× playback bug and add Z to the frames (`backend/src/frames.py`)
2. Build the shared track files
3. Switch the replay to a 3D view following `2d-to-3d-rendering.pdf` (box cars first), then swap in the exported CAD car
4. Add single-car physics and tune it until its lap times match the real ones
5. Add multiple cars racing and play back strategy-engine results and what-ifs
6. Add collisions

## Questions for the meeting

- How comfortable is the team with C++, CMake, and maintaining binding code?
- Which what-if scenarios matter most for the first version?
- How realistic do collisions need to be: believable visuals, or accurate damage and outcomes?
- Could the team prototype the 3D physics in PyChrono first and move to C++ only if it proves too slow?
- Is the fuel effect per lap or per kg?
- Which season is the CAD model based on, and can its PERRINN origin be shipped on the site?
- For live data, is the target real races (live timing feed) or the F1 game (UDP), or both?
- Render on the existing canvas (as the rendering note allows) or move to Three.js now? The CAD car points to Three.js

## Risks

- The lap-time model fit is the main risk for the strategy engine: if it can't predict past races, strategy calls won't be trustworthy
- Physics calibration is the main risk for the 3D simulation: if simulated lap times can't get close to real ones, physics-based what-ifs won't mean much
- The benchmark left out traffic and overtaking, the slowest part of the model; re-measure once it's in
- Neither Chrono nor Jolt has been prototyped against this project's data yet
- Live F1 data is limited and has terms of use; confirm what the project is allowed to use before building on it
