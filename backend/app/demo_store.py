"""Read-only connector to data/demo/EcoSync_Nexus_Demo.sqlite (no CSV re-import or duplication)."""
from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Any

DEMO_SQLITE_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "demo" / "EcoSync_Nexus_Demo.sqlite"


def get_demo_conn() -> sqlite3.Connection:
    if not DEMO_SQLITE_PATH.exists():
        raise FileNotFoundError(f"Demo SQLite database missing at {DEMO_SQLITE_PATH}")
    uri = f"file:{DEMO_SQLITE_PATH.as_posix()}?mode=ro"
    conn = sqlite3.connect(uri, uri=True, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def fetch_demo_sites() -> list[dict[str, Any]]:
    with get_demo_conn() as conn:
        rows = conn.execute("SELECT * FROM sites").fetchall()
        return [dict(r) for r in rows]


def fetch_demo_snapshots() -> dict[str, dict[str, Any]]:
    with get_demo_conn() as conn:
        rows = conn.execute("SELECT * FROM dashboard_snapshot").fetchall()
        return {r["site_id"]: dict(r) for r in rows}


def fetch_demo_devices(site_id: str | None = None) -> list[dict[str, Any]]:
    with get_demo_conn() as conn:
        if site_id:
            rows = conn.execute("SELECT * FROM devices WHERE site_id = ?", (site_id,)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM devices").fetchall()
        return [dict(r) for r in rows]


def fetch_demo_tariffs() -> list[dict[str, Any]]:
    with get_demo_conn() as conn:
        rows = conn.execute("SELECT * FROM tariffs ORDER BY start_minute ASC").fetchall()
        return [dict(r) for r in rows]


def fetch_demo_notifications() -> list[dict[str, Any]]:
    with get_demo_conn() as conn:
        rows = conn.execute("SELECT * FROM notifications").fetchall()
        return [dict(r) for r in rows]


def fetch_demo_scenarios() -> list[dict[str, Any]]:
    with get_demo_conn() as conn:
        rows = conn.execute("SELECT id, site_id, device_id, definition_json FROM scenarios").fetchall()
        out = []
        for r in rows:
            d = json.loads(r["definition_json"])
            out.append(d)
        return out


def fetch_demo_daily(
    site_id: str,
    start_date: str | None = None,
    end_date: str | None = None,
    limit: int = 90,
) -> list[dict[str, Any]]:
    with get_demo_conn() as conn:
        clauses = ["site_id = ?"]
        params: list[Any] = [site_id]
        if start_date:
            clauses.append("local_date >= ?")
            params.append(start_date)
        if end_date:
            clauses.append("local_date <= ?")
            params.append(end_date)
        where = " AND ".join(clauses)
        rows = conn.execute(
            f"SELECT * FROM daily WHERE {where} ORDER BY local_date ASC LIMIT ?",
            (*params, limit),
        ).fetchall()
        return [dict(r) for r in rows]


def fetch_demo_readings_15min(
    site_id: str,
    limit: int = 96,
    start_date: str | None = None,
    end_date: str | None = None,
) -> list[dict[str, Any]]:
    with get_demo_conn() as conn:
        if start_date or end_date:
            clauses = ["site_id = ?"]
            params: list[Any] = [site_id]
            if start_date:
                clauses.append("local_date >= ?")
                params.append(start_date)
            if end_date:
                clauses.append("local_date <= ?")
                params.append(end_date)
            where = " AND ".join(clauses)
            rows = conn.execute(
                f"SELECT * FROM readings_15min WHERE {where} ORDER BY ts_utc ASC",
                tuple(params),
            ).fetchall()
            return [dict(r) for r in rows]

        rows = conn.execute(
            "SELECT * FROM readings_15min WHERE site_id = ? ORDER BY ts_utc DESC LIMIT ?",
            (site_id, limit),
        ).fetchall()
        res = [dict(r) for r in rows]
        res.reverse()
        return res


def fetch_demo_device_loads_15min(site_id: str, device_id: str, limit: int = 96) -> list[dict[str, Any]]:
    with get_demo_conn() as conn:
        rows = conn.execute(
            """
            SELECT dl.ts_utc, dl.power_kw, r.local_date, r.local_time
            FROM device_loads_15min dl
            JOIN readings_15min r ON dl.site_id = r.site_id AND dl.ts_utc = r.ts_utc
            WHERE dl.site_id = ? AND dl.device_id = ?
            ORDER BY dl.ts_utc DESC
            LIMIT ?
            """,
            (site_id, device_id, limit),
        ).fetchall()
        res = [dict(r) for r in rows]
        res.reverse()
        return res


def fetch_demo_forecast_hourly(site_id: str) -> list[dict[str, Any]]:
    with get_demo_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM forecast_hourly WHERE site_id = ? ORDER BY ts_utc ASC",
            (site_id,),
        ).fetchall()
        return [dict(r) for r in rows]
