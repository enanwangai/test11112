from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine

from .config import get_settings

_engine: Engine | None = None


def get_engine() -> Engine:
    global _engine
    if _engine is None:
        settings = get_settings()
        _engine = create_engine(
            settings.database_url,
            pool_pre_ping=True,
            pool_size=3,
            max_overflow=2,
            pool_recycle=280,
            # The SiteGround MySQL user this connects as has REQUIRE SSL on
            # its grant - {} enables TLS on the connection without pinning
            # a specific CA cert.
            connect_args={"ssl": {}},
        )
    return _engine


def db_ping() -> bool:
    """Used by /health only. Never leak the underlying exception here -
    it can contain host/user details, and this endpoint is unauthenticated."""
    try:
        with get_engine().connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False
