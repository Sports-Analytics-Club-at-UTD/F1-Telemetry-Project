from app.services.insights_service import InsightsService
from app.services.openf1_service import OpenF1Service
from app.services.standings_service import StandingsService
from app.services.replay_service import ReplayService
from app.services.stream_service import WebSocketStreamManager
from app.services.telemetry_service import TelemetryService

telemetry_service = TelemetryService()
replay_service = ReplayService()
stream_manager = WebSocketStreamManager()
insights_service = InsightsService()
openf1_service = OpenF1Service()
standings_service = StandingsService()
