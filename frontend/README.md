The TrackSense frontend is a Next.js 16 app (App Router) built with React 19, TypeScript, Tailwind CSS 4 and Three.js. It reads from the FastAPI backend in [`../backend`](../backend/README.md). For an overview of the whole project, see the [root README](../README.md).

You need Node.js 20.9 or newer, which is the minimum for Next.js 16 and the version CI uses. Start the backend first (see the backend README), then in a second terminal:

```bash
cd frontend
npm install
cp .env.example .env.local        # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000. The simulation, live and drivers pages call the backend and show an error or empty state when it isn't running. The other pages use static data and work without it. The Performance page shows generated demo laps (#216), and the ELO and Formulytics numbers are static, not live (#215, #217), so don't quote them as real results. The Telemetry page is a placeholder (#219).

Settings go in `.env.local`. Both variables are read in the browser, which is why they start with `NEXT_PUBLIC_`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000` | Backend base URL for every API call |
| `NEXT_PUBLIC_WS_BASE_URL` | The API URL with `http` changed to `ws` | Optional WebSocket base URL for the replay stream. The live stream always uses the API URL |

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run format` | Prettier over `src` and the config files |
| `npm run cars` | Rebuild the garage car models (see below) |

CI runs `npx eslint src`, `npx tsc --noEmit` and `npx next build` on every pull request into `main`, so run all three before saying a change is done.

The code is grouped by page so each feature's files sit together:

```
src/
├── app/          # one folder per route (simulation, live, garage, drivers, ...), plus layout.tsx and globals.css
├── components/   # UI for each page in components/<page>/; pieces used across pages in components/shared/
├── data/         # static data for each page
└── lib/          # API client, stream clients, shared types and hooks
```

Every backend call goes through `src/lib/api.ts`, so the base URL is set in one place. The live page streams through `lib/liveStream.ts` and `lib/useLiveDrivers.ts`, and the simulation what-if views use `lib/whatIfFromSession.ts` and `lib/whatIfHistorical.ts`. Schedule logic lives in `lib/weekendStatus.ts` and `lib/simulationSchedule.ts`; reuse those for any new date-based page. Styling is Tailwind CSS 4, so match the existing pages before adding new patterns.

The garage loads ready-made GLB files from `public/models/`, which are committed, so you only need `npm run cars` when you add or change a car. It reads the raw models listed in `data/car-models/cars.json` at the repo root, scales and orients them the same way, splits each into named parts (front wing, chassis, tyres and so on) and writes the result to `public/models/`. Use `npm run cars -- mercedes ferrari` to rebuild only some cars, and add `--preview` to also write flat-coloured copies to `data/car-models/preview/` for checking the part sorting. If a part is sorted wrong, add an override to that car in `cars.json` and run it again; the comment at the top of `scripts/prepare-cars.mjs` shows the format. The car models and the interior are CC BY 4.0, which requires visible credit. The site doesn't show it yet, and it must before it goes public (#202).
