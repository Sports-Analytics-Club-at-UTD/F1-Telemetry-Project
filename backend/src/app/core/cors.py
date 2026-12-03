from typing import List, Optional

DEV_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

def parse_cors_origins(value: Optional[str]) -> List[str]:
    """Allowed origins from CORS_ORIGINS: comma-separated, e.g. "https://f1.example.com,http://localhost:3000".

    Unset or blank means the local dev servers. "*" allows any origin.
    """
    if value is None or not value.strip():
        return list(DEV_ORIGINS)
    origins = []
    for item in value.split(","):
        origin = item.strip().rstrip("/")
        if origin and origin not in origins:
            origins.append(origin)
    return origins or list(DEV_ORIGINS)
