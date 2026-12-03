from typing import Any, Dict, Optional, Tuple

class InsightsService:
    @staticmethod
    def find_driver(frame: Dict[str, Any], driver: str) -> Tuple[Optional[str], Optional[Dict[str, Any]]]:
        """Find a driver in a frame by car number ("44", "1") or 3-letter code ("HAM").

        Frames key drivers by car number and keep the code in each car's "abbrev".
        Returns (car number, car data), or (None, None) when the driver isn't in the frame.
        """
        drivers = frame.get("drivers") or {}
        query = driver.strip().upper()
        if query in drivers:
            return query, drivers[query]
        for number, car in drivers.items():
            if str((car or {}).get("abbrev", "")).upper() == query:
                return number, car
        return None, None

    def build_driver_insight(self, frame: Optional[Dict[str, Any]], driver: str) -> Dict[str, Any]:
        query = driver.strip().upper()
        if not frame:
            return {"driver": query, "number": None, "telemetry": None}

        number, driver_data = self.find_driver(frame, query)
        if not driver_data:
            return {"driver": query, "number": None, "telemetry": None}

        tyre_life = driver_data.get("tyre_life")
        return {
            "driver": str(driver_data.get("abbrev") or query),
            "number": number,
            "telemetry": {
                "speed": float(driver_data.get("speed", 0.0)),
                "gear": int(driver_data.get("gear", 0)),
                "throttle": float(driver_data.get("throttle", 0.0)),
                "brake": float(driver_data.get("brake", 0.0)),
                "drs": int(driver_data.get("drs", 0)),
                "compound": driver_data.get("compound") or None,
                # Laps on the current set. None for sessions cached before frames carried it.
                # No degradation estimate until there's a real tyre model (#47).
                "tyre_life": int(tyre_life) if tyre_life is not None else None,
            },
        }

    def build_track_positions(self, frame: Optional[Dict[str, Any]]) -> Dict[str, Any]:
        if not frame:
            return {"drivers": []}

        drivers = frame.get("drivers", {})
        payload = []
        for code, values in drivers.items():
            payload.append(
                {
                    "code": code,
                    "abbrev": values.get("abbrev"),
                    "x": values.get("x"),
                    "y": values.get("y"),
                    "lap": values.get("lap"),
                    "position": values.get("position"),
                }
            )

        payload.sort(key=lambda item: (item.get("position") is None, item.get("position", 99)))
        return {"drivers": payload}
