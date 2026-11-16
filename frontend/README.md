# TrackSense frontend

The web app for TrackSense, built with [Next.js](https://nextjs.org) 16 (App Router), React 19, TypeScript, Tailwind CSS 4 and Three.js. It reads from the FastAPI backend in `../backend`.

## Run it

Create the Conda environment and start the API using the [local development guide](../README.md#local-development-setup). From the repository root in a second terminal:

```bash
conda activate tracksense
cd frontend
npm ci
npm run dev -- --hostname 127.0.0.1
```

Open [http://localhost:3000](http://localhost:3000). Pages that load data (simulation, live, standings) show an error or empty state if the backend isn't reachable.

## Environment variables

To override the defaults, copy `.env.example` to `.env.local`. Both variables are read in the browser, so they must start with `NEXT_PUBLIC_`.

| Variable                   | Default                                      | Purpose                                                   |
| -------------------------- | -------------------------------------------- | --------------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000`                      | Backend base URL for all API calls                        |
| `NEXT_PUBLIC_WS_BASE_URL`  | `NEXT_PUBLIC_API_BASE_URL` with `http` → `ws` | Optional WebSocket base URL for the replay stream         |

## Scripts

| Command          | What it does                                |
| ---------------- | ------------------------------------------- |
| `npm run dev`    | Dev server with hot reload on port 3000     |
| `npm run build`  | Production build (also type-checks)         |
| `npm start`      | Serve the production build                  |
| `npm run lint`   | ESLint                                      |
| `npm run format` | Prettier over `src`                         |

Before opening a PR, run `npx eslint src`, `npx tsc --noEmit` and `npm run build`. CI runs the same checks.

## Where things live

```
src/
├── app/          # Routes, one folder per page (live, simulation, drivers, circuits, ...), plus layout.tsx and globals.css
├── components/   # UI, grouped by page; shared/ holds pieces used across pages
├── data/         # Static data for pages (drivers, circuits, constructors, ...)
└── lib/          # API client (api.ts), shared types, and hooks such as useLiveDrivers
```

- **`app/`**: each page is `app/<route>/page.tsx` and mostly composes components from the matching `components/<route>/` folder.
- **`lib/api.ts`**: every backend call goes through `request()` here, so the base URL is set in one place.
- **`lib/telemetry.ts`**: types for replay frames and track boundaries.
