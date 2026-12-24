"""EcoSync Nexus FastAPI application entrypoint with WebSocket telemetry stream."""
from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.models import AppState, Site
from app.routers import admin_reports, auth, automation_ai, core, devices, energy
from app.seed import seed_database
from app.simulation import compute_site_snapshot

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db, force_reset=False)
    finally:
        db.close()
    yield


app = FastAPI(
    title="EcoSync Nexus API",
    description="Intelligent IoT & AI-Driven Micro-Energy Optimization Platform API",
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(core.router)
app.include_router(devices.router)
app.include_router(energy.router)
app.include_router(automation_ai.router)
app.include_router(admin_reports.router)


@app.websocket("/ws/telemetry")
async def websocket_telemetry(websocket: WebSocket) -> None:
    """Push live site telemetry snapshots every 3 seconds."""
    await websocket.accept()
    try:
        while True:
            site_id = websocket.query_params.get("site_id")
            db = SessionLocal()
            try:
                state = db.query(AppState).filter(AppState.id == 1).first()
                target_id = site_id or (state.active_site_id if state else "microgrid")
                site = db.query(Site).filter(Site.id == target_id).first()
                if site and state:
                    snap = compute_site_snapshot(db, site, state)
                    snap["timestamp_utc"] = snap["timestamp_utc"].isoformat()
                    await websocket.send_json(snap)
            finally:
                db.close()
            await asyncio.sleep(3.0)
    except WebSocketDisconnect:
        return
    except Exception:
        return
