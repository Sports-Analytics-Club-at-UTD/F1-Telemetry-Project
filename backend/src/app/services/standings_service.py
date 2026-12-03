import logging
import threading
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import httpx

logger = logging.getLogger(__name__)

BASE_URL = "https://api.jolpi.ca/ergast/f1"
MIN_GAP_S = 0.3
SEASON_TTL_S = 300
CAREER_TTL_S = 24 * 3600
FIRST_CHAMPIONSHIP = 2001

ROUND_CODES = {
    "albert_park": "AUS", "shanghai": "CHN", "suzuka": "JPN", "miami": "MIA", "villeneuve": "CAN",
    "monaco": "MON", "catalunya": "BAR", "red_bull_ring": "AUT", "silverstone": "GBR", "spa": "BEL",
    "hungaroring": "HUN", "zandvoort": "NED", "monza": "ITA", "madring": "ESP", "baku": "AZE",
    "sepang": "BHR", "bahrain": "BHR", "jeddah": "SAU", "imola": "EMI", "marina_bay": "SIN",
    "americas": "USA", "rodriguez": "MEX", "interlagos": "BRA", "vegas": "LVG", "losail": "QAT",
    "yas_marina": "ABU",
}


class StandingsService:
    def __init__(self) -> None:
        self.client = httpx.Client(base_url=BASE_URL, timeout=15)
        self.lock = threading.Lock()
        self.last_request = 0.0
        self.season_cache: Dict[int, tuple[float, Dict[str, Any]]] = {}
        self.career: Dict[str, Dict[str, int]] = {}
        self.career_at = 0.0
        self.career_running = False
        self.champions: Dict[int, str] = {}

    # ==================== Requests ====================
    def _get(self, path: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        with self.lock:
            for attempt in range(3):
                wait = MIN_GAP_S - (time.time() - self.last_request)
                if wait > 0:
                    time.sleep(wait)
                resp = self.client.get(f"{path}/", params=params)
                self.last_request = time.time()
                if resp.status_code != 429:
                    break
                time.sleep(1.5 * (attempt + 1))
        resp.raise_for_status()
        return resp.json()["MRData"]

    def _all(self, path: str, table: str, key: str) -> List[Dict[str, Any]]:
        out: List[Dict[str, Any]] = []
        offset = 0
        while True:
            data = self._get(path, {"limit": 100, "offset": offset})
            out += data[table][key]
            offset += int(data["limit"])
            if offset >= int(data["total"]):
                return out

    def _total(self, path: str) -> int:
        return int(self._get(path, {"limit": 1})["total"])

    # ==================== Season ====================
    def season(self, year: int) -> Dict[str, Any]:
        hit = self.season_cache.get(year)
        if hit and time.time() - hit[0] < SEASON_TTL_S:
            payload = hit[1]
        else:
            payload = self._build_season(year)
            self.season_cache[year] = (time.time(), payload)
        self._refresh_career(list(payload["drivers"].values()))
        drivers = {
            code: {**d, "career": self.career.get(d["driver_id"])} for code, d in payload["drivers"].items()
        }
        return {**payload, "drivers": drivers, "career_ready": bool(self.career)}

    def _build_season(self, year: int) -> Dict[str, Any]:
        calendar = self._get(f"/{year}/races", {"limit": 100})["RaceTable"]["Races"]
        standings_lists = self._get(f"/{year}/driverstandings")["StandingsTable"]["StandingsLists"]
        races = self._all(f"/{year}/results", "RaceTable", "Races")
        sprints = self._all(f"/{year}/sprint", "RaceTable", "Races")

        # Paged results can split one race across pages; merge rows back by round
        race_rows: Dict[int, List[Dict[str, Any]]] = {}
        for race in races:
            race_rows.setdefault(int(race["round"]), []).extend(race["Results"])
        sprint_points: Dict[int, Dict[str, float]] = {}
        for race in sprints:
            for row in race["SprintResults"]:
                sprint_points.setdefault(int(race["round"]), {})[row["Driver"]["driverId"]] = float(row["points"])

        rounds = [
            {
                "round": int(r["round"]),
                "code": ROUND_CODES.get(r["Circuit"]["circuitId"], r["Circuit"]["Location"]["country"][:3].upper()),
                "name": r["raceName"],
                "sprint": "Sprint" in r,
            }
            for r in calendar
        ]

        drivers: Dict[str, Dict[str, Any]] = {}
        table = standings_lists[0]["DriverStandings"] if standings_lists else []
        for row in table:
            d = row["Driver"]
            driver_id = d["driverId"]
            entered = {rnd: next((x for x in rows if x["Driver"]["driverId"] == driver_id), None) for rnd, rows in race_rows.items()}
            results: List[Optional[float]] = []
            for r in rounds:
                result = entered.get(r["round"])
                sprint = sprint_points.get(r["round"], {}).get(driver_id)
                results.append(None if result is None and sprint is None else float((result or {}).get("points", 0)) + (sprint or 0))
            last_number = next((x["number"] for rnd in sorted(entered, reverse=True) if (x := entered[rnd])), d.get("permanentNumber"))
            drivers[d.get("code") or driver_id[:3].upper()] = {
                "driver_id": driver_id,
                "number": int(last_number) if last_number else None,
                "standing": int(row["position"]) if row.get("position") else None,
                "points": float(row["points"]),
                "wins": int(row["wins"]),
                "born": (d.get("dateOfBirth") or "")[:4],
                "starts": sum(1 for v in entered.values() if v),
                "results": results,
            }

        return {
            "year": year,
            "round": int(standings_lists[0]["round"]) if standings_lists else 0,
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "rounds": rounds,
            "drivers": drivers,
        }

    # ==================== Career ====================
    def _refresh_career(self, drivers: List[Dict[str, Any]]) -> None:
        if self.career_running or (self.career and time.time() - self.career_at < CAREER_TTL_S):
            return
        self.career_running = True
        threading.Thread(target=self._build_career, args=([d["driver_id"] for d in drivers],), daemon=True).start()

    def _build_career(self, driver_ids: List[str]) -> None:
        try:
            this_year = datetime.now(timezone.utc).year
            for season in range(FIRST_CHAMPIONSHIP, this_year + 1):
                if season in self.champions and season < this_year:
                    continue
                lists = self._get(f"/{season}/driverstandings")["StandingsTable"]["StandingsLists"]
                if lists:
                    total_rounds = int(self._get(f"/{season}/races", {"limit": 1})["total"])
                    if int(lists[0]["round"]) == total_rounds:
                        self.champions[season] = lists[0]["DriverStandings"][0]["Driver"]["driverId"]

            career: Dict[str, Dict[str, int]] = {}
            for driver_id in driver_ids:
                base = f"/drivers/{driver_id}"
                career[driver_id] = {
                    "wdc": sum(1 for c in self.champions.values() if c == driver_id),
                    "wins": self._total(f"{base}/results/1"),
                    "podiums": sum(self._total(f"{base}/results/{p}") for p in (1, 2, 3)),
                    "poles": self._total(f"{base}/grid/1/results"),
                }
            self.career = career
            self.career_at = time.time()
        except Exception as exc:
            logger.warning(f"Career stats refresh failed: {exc}")
        finally:
            self.career_running = False
