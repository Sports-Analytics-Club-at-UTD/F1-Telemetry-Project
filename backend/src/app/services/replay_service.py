import time
from threading import Lock
from typing import Any, Dict

FRAME_RATE = 25

class ReplayService:
    def __init__(self) -> None:
        self._lock = Lock()
        self._state: Dict[str, Any] = {
            "is_playing": False,
            "current_frame": 0,
            "playback_speed": 1.0,
            "total_frames": 0,
            "last_update": 0.0,
            "position": 0.0,
        }

    def set_total_frames(self, total_frames: int) -> None:
        with self._lock:
            self._state["total_frames"] = max(0, int(total_frames))
            self._state["current_frame"] = 0
            self._state["position"] = 0.0
            self._state["is_playing"] = False
            self._state["last_update"] = 0.0

    def play(self) -> Dict[str, Any]:
        with self._lock:
            self._state["is_playing"] = True
            self._state["last_update"] = time.time()
            return dict(self._state)

    def pause(self) -> Dict[str, Any]:
        with self._lock:
            self._state["is_playing"] = False
            self._state["last_update"] = 0.0
            return dict(self._state)

    def restart(self) -> Dict[str, Any]:
        with self._lock:
            self._state["current_frame"] = 0
            self._state["position"] = 0.0
            self._state["is_playing"] = False
            self._state["last_update"] = 0.0
            return dict(self._state)

    def seek(self, frame: int) -> Dict[str, Any]:
        with self._lock:
            max_index = max(0, self._state["total_frames"] - 1)
            self._state["current_frame"] = max(0, min(int(frame), max_index))
            self._state["position"] = float(self._state["current_frame"])
            # Keep the clock running so playback carries on smoothly from the new spot
            self._state["last_update"] = time.time() if self._state["is_playing"] else 0.0
            return dict(self._state)

    def set_speed(self, speed: float) -> Dict[str, Any]:
        with self._lock:
            self._state["playback_speed"] = max(0.1, min(10.0, float(speed)))
            return dict(self._state)

    def snapshot(self) -> Dict[str, Any]:
        with self._lock:
            return dict(self._state)

    def tick(self, fps: int = FRAME_RATE) -> Dict[str, Any]:
        with self._lock:
            if not self._state["is_playing"]:
                return dict(self._state)

            now = time.time()
            if self._state["last_update"] == 0.0:
                self._state["last_update"] = now
                return dict(self._state)

            elapsed = now - self._state["last_update"]
            self._state["last_update"] = now
            position = self._state["position"] + elapsed * fps * self._state["playback_speed"]
            last = max(0, self._state["total_frames"] - 1)
            if position >= last:
                self._state["position"] = float(last)
                self._state["current_frame"] = last
                self._state["is_playing"] = False
                self._state["last_update"] = 0.0
            else:
                self._state["position"] = position
                self._state["current_frame"] = int(position)

            return dict(self._state)
