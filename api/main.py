from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .db import db_ping

settings = get_settings()

app = FastAPI(title="JD OS API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    # Bearer-token auth, not cookies - no need for credentialed CORS.
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"service": "JD OS API", "docs": "/docs", "health": "/health"}


@app.get("/health")
def health():
    return {"status": "ok", "db": "connected" if db_ping() else "unreachable"}
