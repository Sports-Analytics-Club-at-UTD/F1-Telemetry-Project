import logging
import json
import os
import ssl
import threading
import time
from typing import Any, Callable, Dict, Optional
import paho.mqtt.client as mqtt

logger = logging.getLogger(__name__)

HOST = "mqtt.openf1.org"
PORT = 8883
# Same names as the REST endpoints
TOPICS = ("location", "car_data", "intervals", "position", "laps", "stints", "race_control", "pit", "weather")
# Tokens last an hour, reconnect before that
TOKEN_REFRESH_S = 50 * 60
QUIET_S = 10

# One MQTT connection to the OpenF1 live feed, shared by every session
class OpenF1Stream:
    def __init__(self, token: Callable[[], Optional[str]]) -> None:
        self.token = token
        self.listeners: Dict[int, Callable[[str, Dict[str, Any]], None]] = {}
        self.client: Optional[mqtt.Client] = None
        self.connected_at = 0.0
        self.last_message = 0.0
        self.lock = threading.Lock()

    # ==================== Health ====================
    def healthy(self) -> bool:
        return self.client is not None and time.time() - self.last_message < QUIET_S

    # ==================== Listeners ====================
    # Send this session's rows to on_row, False without a login
    def listen(self, session_key: int, on_row: Callable[[str, Dict[str, Any]], None]) -> bool:
        self.listeners[session_key] = on_row
        return self.ensure()

    def forget(self, session_key: int) -> None:
        self.listeners.pop(session_key, None)
        if not self.listeners:
            self.stop()

    # ==================== Connection ====================
    def ensure(self) -> bool:
        with self.lock:
            fresh = time.time() - self.connected_at < TOKEN_REFRESH_S
            if self.client is not None and fresh:
                return True

            self.stop()
            token = self.token()
            if not token:
                return False

            client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
            # OpenF1 only reads the token
            client.username_pw_set(os.environ.get("OPENF1_USERNAME") or "tracksense", token)
            client.tls_set(cert_reqs=ssl.CERT_REQUIRED)
            client.on_connect = self.handle_connect
            client.on_message = self.handle_message
            client.reconnect_delay_set(min_delay=1, max_delay=15)
            try:
                client.connect_async(HOST, PORT, keepalive=60)
                client.loop_start()
            except OSError as exc:
                logger.warning(f"OpenF1 stream: could not connect ({exc})")
                return False

            self.client = client
            self.connected_at = time.time()
            return True

    def stop(self) -> None:
        if self.client is not None:
            try:
                self.client.loop_stop()
                self.client.disconnect()
            except Exception:
                pass

        self.client = None

    def handle_connect(self, client: mqtt.Client, userdata: Any, flags: Any, reason: Any, properties: Any = None) -> None:
        if getattr(reason, "is_failure", False):
            logger.warning(f"OpenF1 stream refused: {reason}")
            return

        client.subscribe([(f"v1/{t}", 0) for t in TOPICS])

    def handle_message(self, client: mqtt.Client, userdata: Any, msg: mqtt.MQTTMessage) -> None:
        self.last_message = time.time()
        try:
            row = json.loads(msg.payload)
        except ValueError:
            return

        listener = self.listeners.get(row.get("session_key"))
        if listener:
            listener(msg.topic.removeprefix("v1/"), row)
