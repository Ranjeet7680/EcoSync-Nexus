"""Reports (CSV/XLSX/PDF backed by EcoSync_Nexus_Demo.sqlite), notifications, and RBAC-guarded admin routes."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.config import CURRENCY_SYMBOLS
from app.database import get_db
from app.demo_store import fetch_demo_daily, fetch_demo_readings_15min
from app.exports import build_report_summary_from_demo, export_csv_bytes, export_pdf_bytes, export_xlsx_bytes
from app.models import ActivityLog, AppState, Device, NotificationItem, Site
from app.seed import seed_database
from app.simulation import get_effective_currency

router = APIRouter(prefix="/api", tags=["reports-admin"])


def _resolve_site_id(site_id: str) -> str:
    return "office" if site_id == "commercial" else site_id


def require_admin(request: Request, db: Session = Depends(get_db)) -> str:
    header_role = request.headers.get("X-EcoSync-Role")
    state = db.query(AppState).filter(AppState.id == 1).first()
    effective_role = (header_role or (state.active_role if state else "viewer")).lower()
    if effective_role != "admin":
        raise HTTPException(
            status_code=403,
            detail=f"Forbidden: Admin role required for this action (current role: '{effective_role}').",
        )
    return effective_role


@router.get("/sites/{site_id}/reports/preview")
def preview_report(
    site_id: str,
    start_date: str | None = Query(default="2026-11-24"),
    end_date: str | None = Query(default="2026-12-23"),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    sid = _resolve_site_id(site_id)
    site = db.query(Site).filter(Site.id == sid).first()
    state = db.query(AppState).filter(AppState.id == 1).first()
    if not site or not state:
        raise HTTPException(status_code=404, detail="Site not found")

    s_date = start_date or "2026-11-24"
    e_date = end_date or "2026-12-23"
    readings = fetch_demo_readings_15min(sid, start_date=s_date, end_date=e_date)
    daily_rows = fetch_demo_daily(sid, start_date=s_date, end_date=e_date, limit=95)

    eff_cur = get_effective_currency(site, state)
    sym = CURRENCY_SYMBOLS.get(eff_cur, "₹")
    summary = build_report_summary_from_demo(site, readings, daily_rows, eff_cur, sym, s_date, e_date)
    sample = [
        {
            "timestamp_utc": r["ts_utc"],
            "local_date": r["local_date"],
            "local_time": r["local_time"],
            "solar_kw": round(r["solar_kw"], 2),
            "building_load_kw": round(r["load_kw"], 2),
            "grid_import_kw": round(r["grid_import_kw"], 2),
            "grid_export_kw": round(r["grid_export_kw"], 2),
            "battery_soc_pct": round(r["battery_soc_end_pct"], 1),
        }
        for r in readings[-15:]
    ]
    return {"summary": summary, "sample_rows": sample}


@router.get("/sites/{site_id}/reports/export")
def download_report(
    site_id: str,
    format: str = Query(default="csv", pattern="^(csv|xlsx|pdf)$"),
    start_date: str | None = Query(default="2026-11-24"),
    end_date: str | None = Query(default="2026-12-23"),
    db: Session = Depends(get_db),
) -> Response:
    sid = _resolve_site_id(site_id)
    site = db.query(Site).filter(Site.id == sid).first()
    state = db.query(AppState).filter(AppState.id == 1).first()
    if not site or not state:
        raise HTTPException(status_code=404, detail="Site not found")

    s_date = start_date or "2026-11-24"
    e_date = end_date or "2026-12-23"
    readings = fetch_demo_readings_15min(sid, start_date=s_date, end_date=e_date)
    daily_rows = fetch_demo_daily(sid, start_date=s_date, end_date=e_date, limit=95)

    eff_cur = get_effective_currency(site, state)
    sym = CURRENCY_SYMBOLS.get(eff_cur, "₹")
    summary = build_report_summary_from_demo(site, readings, daily_rows, eff_cur, sym, s_date, e_date)

    filename = f"ecosync-{sid}-{s_date}-to-{e_date}.{format}"
    if format == "csv":
        data = export_csv_bytes(summary, readings)
        return Response(content=data, media_type="text/csv", headers={"Content-Disposition": f'attachment; filename="{filename}"'})
    if format == "xlsx":
        data = export_xlsx_bytes(summary, readings)
        return Response(
            content=data,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    data = export_pdf_bytes(summary, readings)
    return Response(content=data, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="{filename}"'})


@router.get("/sites/{site_id}/notifications")
def list_notifications(site_id: str, db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    sid = _resolve_site_id(site_id)
    rows = db.query(NotificationItem).filter(NotificationItem.site_id == sid).order_by(NotificationItem.timestamp_utc.desc()).all()
    return [
        {
            "id": n.id,
            "site_id": n.site_id,
            "severity": n.severity,
            "title": n.title,
            "message": n.message,
            "link_route": n.link_route,
            "is_read": n.is_read,
            "timestamp_utc": n.timestamp_utc.isoformat(),
        }
        for n in rows
    ]


@router.post("/notifications/{notif_id}/read")
def mark_notification_read(notif_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    n = db.query(NotificationItem).filter(NotificationItem.id == notif_id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    n.is_read = not n.is_read
    db.commit()
    return {"id": n.id, "is_read": n.is_read}


@router.get("/admin/overview")
def admin_overview(db: Session = Depends(get_db)) -> dict[str, Any]:
    state = db.query(AppState).filter(AppState.id == 1).first()
    sites = db.query(Site).all()
    devices = db.query(Device).all()
    logs = db.query(ActivityLog).order_by(ActivityLog.id.desc()).limit(30).all()
    return {
        "active_role": state.active_role if state else "admin",
        "demo_users": [
            {"id": "usr-1", "name": "Ranjeet Kumar", "role": "admin", "scope": "All Sites & Fleet Control"},
            {"id": "usr-2", "name": "Demo Guest Operator", "role": "viewer", "scope": "Read-Only Telemetry & Reports"},
        ],
        "fleet_summary": {
            "total_sites": len(sites),
            "total_devices": len(devices),
            "online": sum(1 for d in devices if d.status == "online"),
            "standby": sum(1 for d in devices if d.status == "standby"),
            "offline": sum(1 for d in devices if d.status == "offline"),
        },
        "activity_log": [
            {
                "id": l.id,
                "site_id": l.site_id,
                "actor_role": l.actor_role,
                "actor_name": l.actor_name,
                "action": l.action,
                "target": l.target,
                "details_json": l.details_json,
                "timestamp_utc": l.timestamp_utc.isoformat(),
            }
            for l in logs
        ],
    }


@router.post("/admin/role-check")
def admin_role_check(role: str = Depends(require_admin)) -> dict[str, Any]:
    return {"authorized": True, "role": role, "message": "Admin access verified."}


@router.post("/admin/fleet/recover-all")
def recover_all_offline(db: Session = Depends(get_db), role: str = Depends(require_admin)) -> dict[str, Any]:
    offline = db.query(Device).filter(Device.status == "offline").all()
    for d in offline:
        d.status = "online" if d.is_on else "standby"
        d.current_kw = round(d.rated_kw * 0.75, 2) if d.is_on else 0.0
        d.last_seen_utc = datetime.now(timezone.utc)
        d.telemetry_note = "Fleet recovery resynced"
    db.add(ActivityLog(site_id="all", actor_role=role, actor_name="Admin Console", action="FLEET_RECOVER_ALL", target=f"{len(offline)} devices", details_json={}))
    db.commit()
    return {"recovered_count": len(offline)}


@router.post("/admin/reset")
def reset_demo(db: Session = Depends(get_db), role: str = Depends(require_admin)) -> dict[str, Any]:
    seed_database(db, force_reset=True)
    return {"status": "reset_complete", "actor_role": role}
