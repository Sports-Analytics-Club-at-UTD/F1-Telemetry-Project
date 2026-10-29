# TrackSense frontend

The web app for TrackSense, built with [Next.js](https://nextjs.org) 16 (App Router), React 19, TypeScript, Tailwind CSS 4 and Three.js. It reads from the FastAPI backend in `../backend`.

## Run it

You need Node.js 20 or newer and the backend running. From the repo root, start the backend first:

```bash
cd backend/src
uvicorn main:app --port 8000 --reload
```

Then, in a second terminal:

```bash
cd frontend
npm install
cp .env.example .env.local        # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Pages that load data (simulation, live, standings) show an error or empty state if the backend isn't reachable.

## Environment variables

Set these in `.env.local`. Both are read in the browser, so they must start with `NEXT_PUBLIC_`.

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
