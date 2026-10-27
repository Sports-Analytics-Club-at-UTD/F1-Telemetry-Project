from typing import Any, Dict, List
import numpy as np

GRID_STEP_M = 20.0
MINISECTORS = 25

def _driver_series(frames: List[Dict[str, Any]]) -> Dict[str, Dict[str, np.ndarray]]:
    cols = ("lap", "dist", "speed", "throttle", "brake", "gear")
    raw: Dict[str, Dict[str, list]] = {}
    for f in frames:
        t = float(f.get("t", 0.0))
        for code, d in f["drivers"].items():
            row = raw.setdefault(code, {"t": [], "pit": [], "done": [], "abbrev": d.get("abbrev", code), **{c: [] for c in cols}})
            row["t"].append(t)
            for c in cols:
                row[c].append(float(d.get(c) or 0.0))
            row["pit"].append(bool(d.get("pitting")))
            row["done"].append(bool(d.get("finished") or d.get("out")))
    out: Dict[str, Dict[str, np.ndarray]] = {}
    for code, row in raw.items():
        out[code] = {k: (np.asarray(v) if k != "abbrev" else v) for k, v in row.items()}
    return out

def _laps(s: Dict[str, np.ndarray]) -> List[tuple]:
    lap = s["lap"].astype(int)
    done = s["done"]
    out = []
    starts = np.flatnonzero(np.diff(lap, prepend=lap[0] - 1) != 0)
    for k, i0 in enumerate(starts):
        i1 = starts[k + 1] if k + 1 < len(starts) else None
        if i1 is None:
            # Last lap counts only if the car took the flag on it
            finish = np.flatnonzero(done[i0:])
            if not len(finish):
                continue
            i1 = i0 + int(finish[0])
        if i1 - i0 > 25:
            out.append((int(lap[i0]), int(i0), int(i1)))
    return out

def build_lap_breakdown(frames: List[Dict[str, Any]]) -> Dict[str, Any]:
    series = _driver_series(frames)

    lengths = []
    for s in series.values():
        for _, i0, i1 in _laps(s):
            lengths.append(float(s["dist"][i1] - s["dist"][i0]))
    lengths = [x for x in lengths if x > 500]
    if not lengths:
        return {"grid": [], "edges": [], "drivers": {}}
    lap_len = float(np.median(lengths))
    grid = np.arange(0.0, lap_len, GRID_STEP_M)
    edges = np.linspace(0, len(grid) - 1, MINISECTORS + 1).astype(int)

    drivers: Dict[str, Any] = {}
    for code, s in series.items():
        laps = []
        for n, i0, i1 in _laps(s):
            t = s["t"][i0 : i1 + 1] - s["t"][i0]
            d = s["dist"][i0 : i1 + 1] - s["dist"][i0]
            d, first = np.unique(d, return_index=True)
            if len(d) < 10 or d[-1] < lap_len * 0.9:
                continue
            tt = t[first]
            d = d / d[-1] * lap_len
            at = np.interp(grid, d, tt)
            time_s = float(s["t"][i1] - s["t"][i0])
            at = at * (time_s / max(1e-6, float(np.interp(lap_len, d, tt)) or time_s))
            ch = {}
            for c in ("speed", "throttle", "brake", "gear"):
                v = s[c][i0 : i1 + 1][first]
                ch[c] = np.interp(grid, d, v)
            if np.nanmax(ch["brake"]) <= 1.5:
                ch["brake"] = ch["brake"] * 100.0
            laps.append(
                {
                    "lap": n,
                    "start_t": round(float(s["t"][i0]), 2),
                    "end_t": round(float(s["t"][i1]), 2),
                    "time_s": round(time_s, 3),
                    "pit": bool(s["pit"][i0 : i1 + 1].any()),
                    "minis": [round(float(at[edges[k + 1]] - at[edges[k]]), 3) for k in range(MINISECTORS)],
                    "at": [round(float(v), 2) for v in at],
                    "speed": [round(float(v)) for v in ch["speed"]],
                    "throttle": [round(float(v)) for v in ch["throttle"]],
                    "brake": [round(float(v)) for v in ch["brake"]],
                    "gear": [int(round(float(v))) for v in ch["gear"]],
                }
            )
        drivers[code] = {"abbrev": s["abbrev"], "laps": laps}
    return {
        "lap_length_m": round(lap_len, 1),
        "grid": [round(float(v)) for v in grid],
        "edges": [int(e) for e in edges],
        "drivers": drivers,
    }


def lap_breakdown_for(cache: Dict[str, Any], code: str) -> Dict[str, Any]:
    focus = cache["drivers"].get(code)
    if focus is None:
        return {"code": code, "laps": [], "field": {}, "grid": cache["grid"], "edges": cache["edges"]}
    field = {
        c: [{"lap": l["lap"], "end_t": l["end_t"], "minis": l["minis"], "pit": l["pit"]} for l in d["laps"]]
        for c, d in cache["drivers"].items()
    }
    return {
        "code": code,
        "abbrev": focus["abbrev"],
        "lap_length_m": cache.get("lap_length_m"),
        "grid": cache["grid"],
        "edges": cache["edges"],
        "laps": focus["laps"],
        "field": field,
    }
