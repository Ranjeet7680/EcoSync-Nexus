"""Comprehensive backend test suite for EcoSync Nexus + EcoSync_Nexus_Demo.sqlite integration."""
from __future__ import annotations

import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(BACKEND_DIR))

os.environ["DATABASE_URL"] = f"sqlite:///{(Path(__file__).resolve().parent / 'test_ecosync.db').as_posix()}"

from app.database import Base, SessionLocal, engine
from app.demo_store import (
    fetch_demo_daily,
    fetch_demo_device_loads_15min,
    fetch_demo_forecast_hourly,
    fetch_demo_readings_15min,
)
from app.forecasting import generate_demand_forecast
from app.main import app
from app.seed import seed_database
from app.simulation import solve_power_balance


@pytest.fixture(scope="module")
def client():
    test_db = Path(__file__).resolve().parent / "test_ecosync.db"
    if test_db.exists():
        test_db.unlink()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_database(db, force_reset=True)
    db.close()
    with TestClient(app) as c:
        yield c
    engine.dispose()
    if test_db.exists():
        test_db.unlink()


def test_demo_sqlite_connected_without_duplication(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["demo_sqlite_connected"] is True
    assert data["sites"] == 3
    assert data["demo_daily_per_site"] == 90
    assert data["demo_15min_per_site"] == 8640  # 90 * 96

    # Repeated seed call must NOT duplicate sites or devices
    db = SessionLocal()
    try:
        seed_database(db, force_reset=False)
    finally:
        db.close()
    sites = client.get("/api/sites").json()
    assert len(sites) == 3
    assert {s["id"] for s in sites} == {"home", "office", "microgrid"}
    assert len(client.get("/api/sites/home/devices").json()) == 16
    assert len(client.get("/api/sites/office/devices").json()) == 16
    assert len(client.get("/api/sites/microgrid/devices").json()) == 16


def test_default_site_is_microgrid_and_ist_timezone(client: TestClient):
    st = client.get("/api/state").json()
    assert st["active_site_id"] == "microgrid"
    sites = {s["id"]: s for s in client.get("/api/sites").json()}
    assert sites["home"]["timezone"] == "Asia/Kolkata"
    assert sites["home"]["currency"] == "INR"


def test_demo_15min_readings_and_device_loads_match():
    # Sum of device_loads_15min for a site and ts_utc equals readings_15min.load_kw
    r15 = fetch_demo_readings_15min("home", limit=96)
    assert len(r15) == 96
    for r in r15:
        lhs = r["solar_kw"] + r["grid_import_kw"] + r["battery_discharge_kw"]
        rhs = r["load_kw"] + r["battery_charge_kw"] + r["grid_export_kw"]
        assert abs(lhs - rhs) < 1e-4

    ev_loads = fetch_demo_device_loads_15min("home", "home-ev", limit=96)
    assert len(ev_loads) == 96
    assert len(fetch_demo_daily("home", limit=95)) == 90
    assert len(fetch_demo_forecast_hourly("home")) == 24


def test_reference_snapshot_matches_dashboard_snapshot_csv(client: TestClient):
    client.patch("/api/state", json={"mode": "reference", "active_site_id": "home"})
    home_snap = client.get("/api/sites/home/snapshot").json()
    assert home_snap["solar_kw"] == 6.42
    assert home_snap["building_load_kw"] == 4.32
    assert home_snap["grid_export_kw"] == 2.10
    assert home_snap["battery_soc_pct"] == 78.0
    assert home_snap["grid_independence_pct"] == 83.69
    assert home_snap["est_monthly_bill"] == 1041.89

    mg_snap = client.get("/api/sites/microgrid/snapshot").json()
    assert mg_snap["solar_kw"] == 112.8
    assert mg_snap["building_load_kw"] == 86.4
    assert mg_snap["battery_charge_kw"] == 10.0
    assert mg_snap["grid_export_kw"] == 16.4
    assert mg_snap["battery_soc_pct"] == 72.0

    client.patch("/api/state", json={"mode": "live", "active_site_id": "microgrid"})


def test_scenarios_json_isolated_ev_pump_and_dropout(client: TestClient):
    ev_res = client.post("/api/scenarios/ev/run").json()
    assert ev_res["verified"] is True
    assert ev_res["computed_tou"]["immediate_cost"] == 108.0
    assert ev_res["computed_tou"]["recommended_cost"] == 60.0
    assert ev_res["computed_tou"]["potential_savings"] == 48.0
    assert ev_res["computed_flat_savings"] == 0.0

    pump_res = client.post("/api/scenarios/solar_pump/run").json()
    assert pump_res["verified"] is True
    assert pump_res["computed"]["surplus_kw"] == 2.5
    assert pump_res["computed"]["remaining_export_kw"] == 0.5

    drop_res = client.post("/api/scenarios/dropout/run").json()
    assert drop_res["verified"] is True
    assert drop_res["device_id"] == "office-lights"


def test_power_balance_invariant_and_battery_limits():
    res = solve_power_balance(
        solar_kw=8.0,
        building_load_kw=2.0,
        battery_soc_pct=50.0,
        battery_capacity_kwh=24.0,
        reserve_pct=15.0,
        max_rate_kw=4.0,
        dt_hours=1.0,
    )
    assert res.balance_error_kw < 1e-5
    assert res.battery_charge_kw == 4.0
    assert res.grid_export_kw == 2.0


def test_device_pair_toggle_offline_recovery_and_site_isolation(client: TestClient):
    rooms = client.get("/api/sites/home/rooms").json()
    paired = client.post(
        "/api/sites/home/devices/pair",
        json={"name": "Lab Heat Recovery", "category": "hvac", "room_id": rooms[0]["id"], "rated_kw": 1.2, "priority": 3},
    ).json()
    dev_id = paired["id"]

    # Site isolation
    assert all(d["id"] != dev_id for d in client.get("/api/sites/microgrid/devices").json())

    # Offline / recover check
    off = client.post(f"/api/devices/{dev_id}/offline").json()
    assert off["status"] == "offline"
    assert off["reading_available"] is False
    assert off["current_kw"] is None
    assert client.post(f"/api/devices/{dev_id}/toggle").status_code == 409

    rec = client.post(f"/api/devices/{dev_id}/recover").json()
    assert rec["reading_available"] is True

    # Real device_loads_15min history returned for seeded device
    office_lights = client.get("/api/devices/office-lights").json()
    assert office_lights["history_source"] == "EcoSync_Nexus_Demo.sqlite:device_loads_15min"
    assert len(office_lights["history_24h"]) == 96


def test_rbac_viewer_blocked_from_admin_actions(client: TestClient):
    assert client.post("/api/admin/role-check", headers={"X-EcoSync-Role": "viewer"}).status_code == 403
    assert client.post("/api/admin/reset", headers={"X-EcoSync-Role": "viewer"}).status_code == 403
    assert client.post("/api/admin/role-check", headers={"X-EcoSync-Role": "admin"}).status_code == 200


def test_forecasting_and_reports_match_demo_sqlite(client: TestClient):
    fc = client.get("/api/sites/home/forecast?horizon=24h").json()
    assert fc["mode"] == "chronological_holdout_evaluated"
    assert len(fc["demo_forecast_hourly"]) == 24
    assert fc["demo_baseline_holdout_mae_kw"] == 0.3704

    assert generate_demand_forecast([], horizon_hours=12)["mode"] == "insufficient_history_fallback"

    prev = client.get("/api/sites/home/reports/preview?start_date=2026-12-01&end_date=2026-12-23").json()
    assert prev["summary"]["net_amount"] == 773.02

    csv_res = client.get("/api/sites/home/reports/export?format=csv&start_date=2026-12-01&end_date=2026-12-23")
    assert csv_res.status_code == 200
    assert "773.02" in csv_res.text
    assert client.get("/api/sites/home/reports/export?format=xlsx&start_date=2026-12-01&end_date=2026-12-23").content[:2] == b"PK"
    assert client.get("/api/sites/home/reports/export?format=pdf&start_date=2026-12-01&end_date=2026-12-23").content[:4] == b"%PDF"



def test_auth_registration_otp_reset_and_sessions(client: TestClient):
    # 1. Seeded demo login + invalid password rejection
    bad = client.post("/api/auth/login", json={"email": "ranjeet.kumar@nexora.energy", "password": "WrongPassword1"})
    assert bad.status_code == 401

    demo_login = client.post("/api/auth/login", json={"email": "ranjeet.kumar@nexora.energy", "password": "EcoSync#2026"})
    assert demo_login.status_code == 200
    assert demo_login.json()["user"]["email"] == "ranjeet.kumar@nexora.energy"

    # 2. Register new user -> cannot login until email OTP verified
    reg = client.post(
        "/api/auth/register",
        json={"full_name": "Aarav Sharma", "email": "aarav@nexora.energy", "password": "GridUser#2026"},
    )
    assert reg.status_code == 200
    otp_code = reg.json()["demo_otp_preview"]
    assert len(otp_code) == 6

    unverified_login = client.post("/api/auth/login", json={"email": "aarav@nexora.energy", "password": "GridUser#2026"})
    assert unverified_login.status_code == 403

    # 3. Verify OTP (single-use check)
    verify_ok = client.post("/api/auth/verify-email", json={"email": "aarav@nexora.energy", "code": otp_code})
    assert verify_ok.status_code == 200
    token = verify_ok.json()["access_token"]
    assert verify_ok.json()["user"]["is_verified"] is True

    replay = client.post("/api/auth/verify-email", json={"email": "aarav@nexora.energy", "code": otp_code})
    assert replay.status_code == 400

    # 4. Authenticated /me check & session listing
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).json()
    assert me["authenticated"] is True
    assert me["user"]["email"] == "aarav@nexora.energy"
    assert len(me["sessions"]) >= 1

    # 5. Forgot password -> reset password -> login with new password
    fp = client.post("/api/auth/forgot-password", json={"email": "aarav@nexora.energy"})
    assert fp.status_code == 200
    reset_code = fp.json()["demo_reset_code"]

    rp = client.post(
        "/api/auth/reset-password",
        json={"email": "aarav@nexora.energy", "code": reset_code, "new_password": "NewGridUser#99"},
    )
    assert rp.status_code == 200

    re_login = client.post("/api/auth/login", json={"email": "aarav@nexora.energy", "password": "NewGridUser#99"})
    assert re_login.status_code == 200
    tok2 = re_login.json()["access_token"]

    # 6. Logout revokes active session
    lo = client.post("/api/auth/logout", headers={"Authorization": f"Bearer {tok2}"})
    assert lo.status_code == 200
    me_after = client.get("/api/auth/me", headers={"Authorization": f"Bearer {tok2}"}).json()
    assert me_after["authenticated"] is False



def test_neem_house_energy_conservation_and_wind_telemetry(client: TestClient):
    assert client.post("/api/admin/reset", headers={"X-EcoSync-Role": "admin"}).status_code == 200
    res = client.get("/api/sites/home/snapshot")
    assert res.status_code == 200
    snap = res.json()
    assert snap["solar_kw"] == 6.42
    assert snap["building_load_kw"] == 4.32
    assert snap["battery_charge_kw"] == 2.10
    assert snap["wind_kw"] == 0.0
    assert snap["grid_import_kw"] == 0.0
    assert snap["grid_export_kw"] == 0.0
    assert snap["conversion_loss_kw"] == 0.105
    assert snap["power_balance_error_kw"] == 0.0
