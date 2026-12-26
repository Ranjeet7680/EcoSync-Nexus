"""Device fleet, pairing, room assignment, toggle, offline simulation, and recovery routes."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.demo_store import fetch_demo_device_loads_15min
from app.models import ActivityLog, Device, Room, Site
from app.schemas import DeviceCreate, DeviceUpdate, RoomCreate

router = APIRouter(prefix="/api", tags=["devices"])


def _resolve_site_id(site_id: str) -> str:
    return "office" if site_id == "commercial" else site_id


def _device_to_dict(d: Device, room_map: dict[str, str]) -> dict[str, Any]:
    available = d.status != "offline"
    return {
        "id": d.id,
        "site_id": d.site_id,
        "room_id": d.room_id,
        "room_name": room_map.get(d.room_id or "", "Unassigned"),
        "name": d.name,
        "category": d.category,
        "rated_kw": d.rated_kw,
        "current_kw": d.current_kw if available else None,
        "reading_available": available,
        "status": d.status,
        "is_on": d.is_on,
        "mode": d.mode,
        "priority": d.priority,
        "manual_override": d.manual_override,
        "schedule_json": d.schedule_json,
        "telemetry_note": "Unavailable (Offline)" if not available else d.telemetry_note,
        "last_seen_utc": d.last_seen_utc.isoformat(),
    }


@router.get("/sites/{site_id}/devices")
def list_devices(site_id: str, db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    sid = _resolve_site_id(site_id)
    rooms = {r.id: r.name for r in db.query(Room).filter(Room.site_id == sid).all()}
    devices = db.query(Device).filter(Device.site_id == sid).order_by(Device.priority.asc(), Device.name.asc()).all()
    return [_device_to_dict(d, rooms) for d in devices]


@router.post("/sites/{site_id}/devices/pair")
def pair_device(site_id: str, payload: DeviceCreate, db: Session = Depends(get_db)) -> dict[str, Any]:
    sid = _resolve_site_id(site_id)
    site = db.query(Site).filter(Site.id == sid).first()
    if not site:
        raise HTTPException(status_code=404, detail="Site not found")

    dev_id = f"{sid}-dev-{int(datetime.now(timezone.utc).timestamp() * 1000) % 100000}"
    dev = Device(
        id=dev_id,
        site_id=sid,
        room_id=payload.room_id,
        name=payload.name,
        category=payload.category,
        rated_kw=payload.rated_kw,
        current_kw=round(payload.rated_kw * 0.6, 2),
        status="online",
        is_on=True,
        mode=payload.mode,
        priority=payload.priority,
        manual_override=False,
        schedule_json={"window": "Auto", "paired": True, "controllable": True},
        telemetry_note="Newly paired Zigbee/Matter node",
        last_seen_utc=datetime.now(timezone.utc),
    )
    db.add(dev)
    db.add(ActivityLog(site_id=sid, actor_role="admin", actor_name="Operator", action="DEVICE_PAIRED", target=dev.name, details_json={"device_id": dev_id, "room_id": payload.room_id}))
    db.commit()
    rooms = {r.id: r.name for r in db.query(Room).filter(Room.site_id == sid).all()}
    return _device_to_dict(dev, rooms)


@router.get("/devices/{device_id}")
def get_device(device_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    dev = db.query(Device).filter(Device.id == device_id).first()
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")
    rooms = {r.id: r.name for r in db.query(Room).filter(Room.site_id == dev.site_id).all()}

    # Match real 15-min historical power from EcoSync_Nexus_Demo.sqlite by site_id + device_id + ts_utc
    demo_loads = fetch_demo_device_loads_15min(dev.site_id, dev.id, limit=96)
    history = [
        {
            "timestamp_utc": row["ts_utc"],
            "local_label": row["local_time"],
            "kw": round(row["power_kw"], 3),
        }
        for row in demo_loads
    ]

    data = _device_to_dict(dev, rooms)
    data["history_24h"] = history
    data["history_source"] = "EcoSync_Nexus_Demo.sqlite:device_loads_15min" if history else "user_paired_device"
    return data


@router.patch("/devices/{device_id}")
def update_device(device_id: str, payload: DeviceUpdate, db: Session = Depends(get_db)) -> dict[str, Any]:
    dev = db.query(Device).filter(Device.id == device_id).first()
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")

    if payload.name is not None:
        dev.name = payload.name
    if payload.room_id is not None:
        dev.room_id = payload.room_id
    if payload.rated_kw is not None:
        dev.rated_kw = payload.rated_kw
    if payload.priority is not None:
        dev.priority = payload.priority
    if payload.mode is not None:
        dev.mode = payload.mode
    if payload.manual_override is not None:
        dev.manual_override = payload.manual_override
    if payload.schedule_json is not None:
        dev.schedule_json = payload.schedule_json
    if payload.telemetry_note is not None:
        dev.telemetry_note = payload.telemetry_note
    if payload.is_on is not None:
        dev.is_on = payload.is_on
        if dev.status != "offline":
            dev.status = "online" if dev.is_on else "standby"
            dev.current_kw = round(dev.rated_kw * 0.75, 2) if dev.is_on else 0.0
    if payload.status is not None:
        dev.status = payload.status
        if payload.status == "offline":
            dev.current_kw = None
        else:
            dev.current_kw = round(dev.rated_kw * 0.75, 2) if dev.is_on else 0.0
            dev.last_seen_utc = datetime.now(timezone.utc)

    db.add(ActivityLog(site_id=dev.site_id, actor_role="admin", actor_name="Operator", action="DEVICE_UPDATED", target=dev.name, details_json=payload.model_dump(exclude_none=True)))
    db.commit()
    rooms = {r.id: r.name for r in db.query(Room).filter(Room.site_id == dev.site_id).all()}
    return _device_to_dict(dev, rooms)


@router.post("/devices/{device_id}/toggle")
def toggle_device(device_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    dev = db.query(Device).filter(Device.id == device_id).first()
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")
    if dev.status == "offline":
        raise HTTPException(status_code=409, detail=f"{dev.name} is offline. Recover connection before toggling.")

    dev.is_on = not dev.is_on
    dev.status = "online" if dev.is_on else "standby"
    if dev.category in ("ev", "water_pump"):
        dev.current_kw = dev.rated_kw if dev.is_on else 0.0
    else:
        dev.current_kw = round(dev.rated_kw * 0.75, 2) if dev.is_on else 0.0
    dev.last_seen_utc = datetime.now(timezone.utc)
    dev.telemetry_note = f"{dev.current_kw:.2f} kW · {dev.mode}" if dev.is_on else "0.00 kW · Standby"

    db.add(ActivityLog(site_id=dev.site_id, actor_role="admin", actor_name="Operator", action="DEVICE_TOGGLED", target=dev.name, details_json={"is_on": dev.is_on, "current_kw": dev.current_kw}))
    db.commit()
    rooms = {r.id: r.name for r in db.query(Room).filter(Room.site_id == dev.site_id).all()}
    return _device_to_dict(dev, rooms)


@router.post("/devices/{device_id}/offline")
def simulate_offline(device_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    dev = db.query(Device).filter(Device.id == device_id).first()
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")
    dev.status = "offline"
    dev.current_kw = None
    dev.telemetry_note = "Telemetry link lost · Stale reading"
    db.add(ActivityLog(site_id=dev.site_id, actor_role="system", actor_name="Telemetry Watchdog", action="DEVICE_OFFLINE", target=dev.name, details_json={"device_id": dev.id}))
    db.commit()
    rooms = {r.id: r.name for r in db.query(Room).filter(Room.site_id == dev.site_id).all()}
    return _device_to_dict(dev, rooms)


@router.post("/devices/{device_id}/recover")
def recover_device(device_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    dev = db.query(Device).filter(Device.id == device_id).first()
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")
    dev.status = "online" if dev.is_on else "standby"
    dev.current_kw = round(dev.rated_kw * 0.75, 2) if dev.is_on else 0.0
    dev.last_seen_utc = datetime.now(timezone.utc)
    dev.telemetry_note = f"Resynchronized · {dev.current_kw:.2f} kW"
    db.add(ActivityLog(site_id=dev.site_id, actor_role="admin", actor_name="Operator", action="DEVICE_RECOVERED", target=dev.name, details_json={"device_id": dev.id}))
    db.commit()
    rooms = {r.id: r.name for r in db.query(Room).filter(Room.site_id == dev.site_id).all()}
    return _device_to_dict(dev, rooms)


@router.delete("/devices/{device_id}")
def delete_device(device_id: str, db: Session = Depends(get_db)) -> dict[str, str]:
    dev = db.query(Device).filter(Device.id == device_id).first()
    if not dev:
        raise HTTPException(status_code=404, detail="Device not found")
    db.add(ActivityLog(site_id=dev.site_id, actor_role="admin", actor_name="Operator", action="DEVICE_REMOVED", target=dev.name, details_json={"device_id": dev.id}))
    db.delete(dev)
    db.commit()
    return {"deleted": device_id}


@router.get("/sites/{site_id}/rooms")
def list_rooms(site_id: str, db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    sid = _resolve_site_id(site_id)
    rooms = db.query(Room).filter(Room.site_id == sid).all()
    devices = db.query(Device).filter(Device.site_id == sid).all()
    res = []
    for r in rooms:
        r_devs = [d for d in devices if d.room_id == r.id]
        total_kw = sum(max(0.0, d.current_kw or 0.0) for d in r_devs if d.status != "offline" and d.is_on and d.category not in ("solar", "wind", "battery", "meter"))
        res.append({
            "id": r.id,
            "site_id": r.site_id,
            "name": r.name,
            "zone_type": r.zone_type,
            "target_temp_c": r.target_temp_c,
            "device_count": len(r_devs),
            "total_kw": round(total_kw, 2),
        })
    return res


@router.post("/sites/{site_id}/rooms")
def create_room(site_id: str, payload: RoomCreate, db: Session = Depends(get_db)) -> dict[str, Any]:
    sid = _resolve_site_id(site_id)
    room = Room(
        id=f"{sid}-room-{int(datetime.now(timezone.utc).timestamp()) % 10000}",
        site_id=sid,
        name=payload.name,
        zone_type=payload.zone_type,
        target_temp_c=payload.target_temp_c,
    )
    db.add(room)
    db.commit()
    return {"id": room.id, "site_id": room.site_id, "name": room.name, "zone_type": room.zone_type, "target_temp_c": room.target_temp_c, "device_count": 0, "total_kw": 0.0}
