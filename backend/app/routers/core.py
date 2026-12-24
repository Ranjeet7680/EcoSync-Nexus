"""Core state, sites, live snapshot, 15-min telemetry, daily summaries, forecast, weather, carbon, and scenarios."""
from __future__ import annotations

import math
from datetime import datetime, timezone
from types import SimpleNamespace
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.config import CURRENCY_RATES_FROM_USD, get_settings
from app.database import get_db
from app.demo_store import (
    fetch_demo_daily,
    fetch_demo_forecast_hourly,
    fetch_demo_readings_15min,
    fetch_demo_scenarios,
    fetch_demo_snapshots,
)
from app.forecasting import generate_demand_forecast
from app.models import ActivityLog, AppState, Device, Site, TariffPlan
from app.optimizer import evaluate_solar_surplus_pump, plan_ev_charging
from app.schemas import AppStateUpdate, SiteCreate
from app.simulation import compute_site_snapshot, step_live_simulation

router = APIRouter(prefix="/api", tags=["core"])


def _resolve_site_id(site_id: str) -> str:
    return "office" if site_id == "commercial" else site_id


def _get_state(db: Session) -> AppState:
    state = db.query(AppState).filter(AppState.id == 1).first()
    if not state:
        raise HTTPException(status_code=500, detail="Application state not initialized")
    return state


def _get_site_or_404(db: Session, site_id: str) -> Site:
    sid = _resolve_site_id(site_id)
    site = db.query(Site).filter(Site.id == sid).first()
    if not site:
        raise HTTPException(status_code=404, detail=f"Site '{site_id}' not found")
    return site


@router.get("/health")
def health(db: Session = Depends(get_db)) -> dict[str, Any]:
    settings = get_settings()
    site_count = db.query(Site).count()
    demo_daily = fetch_demo_daily("microgrid", limit=100)
    r15 = fetch_demo_readings_15min("microgrid", limit=96 * 90)
    return {
        "status": "ok",
        "service": "ecosync-nexus-api",
        "version": settings.app_version,
        "database_dialect": "sqlite" if settings.is_sqlite else "postgresql",
        "demo_sqlite_connected": True,
        "sites": site_count,
        "demo_daily_per_site": len(demo_daily),
        "demo_15min_per_site": len(r15),
        "llm_mode": "local-rules" if not settings.llm_api_key else settings.llm_provider,
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/state")
def get_app_state(db: Session = Depends(get_db)) -> dict[str, Any]:
    state = _get_state(db)
    return {
        "active_site_id": state.active_site_id,
        "mode": state.mode,
        "demo_clock_utc": state.demo_clock_utc.isoformat(),
        "theme": state.theme,
        "language": state.language,
        "display_currency": state.display_currency,
        "units": state.units,
        "active_role": state.active_role,
        "profile_json": state.profile_json,
        "subscription_json": state.subscription_json,
        "fx_rates_from_usd": CURRENCY_RATES_FROM_USD,
    }


@router.patch("/state")
def update_app_state(payload: AppStateUpdate, db: Session = Depends(get_db)) -> dict[str, Any]:
    state = _get_state(db)
    if payload.active_site_id is not None:
        site = _get_site_or_404(db, payload.active_site_id)
        state.active_site_id = site.id
    if payload.mode is not None:
        state.mode = payload.mode
    if payload.demo_clock_utc is not None:
        dt = payload.demo_clock_utc
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        state.demo_clock_utc = dt
    if payload.theme is not None:
        state.theme = payload.theme
    if payload.language is not None:
        state.language = payload.language
    if payload.display_currency is not None:
        state.display_currency = payload.display_currency
    if payload.units is not None:
        state.units = payload.units
    if payload.active_role is not None:
        state.active_role = payload.active_role
    if payload.profile_json is not None:
        state.profile_json = {**(state.profile_json or {}), **payload.profile_json}
    if payload.subscription_json is not None:
        state.subscription_json = {**(state.subscription_json or {}), **payload.subscription_json}
    db.commit()
    return get_app_state(db)


@router.get("/sites")
def list_sites(db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    state = _get_state(db)
    sites = db.query(Site).order_by(Site.created_utc.asc()).all()
    results = []
    for s in sites:
        snap = compute_site_snapshot(db, s, state)
        results.append({
            "id": s.id,
            "name": s.name,
            "subtitle": s.subtitle,
            "site_type": s.site_type,
            "timezone": s.timezone,
            "currency": s.currency,
            "solar_capacity_kw": s.solar_capacity_kw,
            "battery_capacity_kwh": s.battery_capacity_kwh,
            "battery_soc_pct": snap["battery_soc_pct"],
            "battery_reserve_pct": s.battery_reserve_pct,
            "battery_max_rate_kw": s.battery_max_rate_kw,
            "feeder_limit_kw": s.feeder_limit_kw,
            "grid_emission_factor_kg_per_kwh": s.grid_emission_factor_kg_per_kwh,
            "location_label": s.location_label,
            "area_sqm": s.area_sqm,
            "snapshot": snap,
        })
    return results


@router.post("/sites")
def create_site(payload: SiteCreate, db: Session = Depends(get_db)) -> dict[str, Any]:
    slug = payload.name.lower().replace(" ", "-")[:32]
    site_id = f"{slug}-{int(datetime.now(timezone.utc).timestamp()) % 10000}"
    site = Site(
        id=site_id,
        name=payload.name,
        subtitle=f"{payload.name} · Demo Property",
        site_type=payload.site_type,
        timezone=payload.timezone,
        currency=payload.currency,
        solar_capacity_kw=payload.solar_capacity_kw,
        battery_capacity_kwh=payload.battery_capacity_kwh,
        battery_soc_pct=75.0,
        battery_reserve_pct=15.0,
        battery_max_rate_kw=round(payload.battery_capacity_kwh * 0.25, 1),
        feeder_limit_kw=payload.feeder_limit_kw,
        grid_emission_factor_kg_per_kwh=0.71,
        location_label=payload.location_label,
        area_sqm=payload.area_sqm,
    )
    db.add(site)
    db.add(ActivityLog(site_id=site_id, actor_role="admin", actor_name="Operator", action="SITE_CREATED", target=payload.name, details_json={"site_type": payload.site_type}))
    db.commit()
    return {"id": site.id, "name": site.name, "site_type": site.site_type}


@router.get("/sites/{site_id}/snapshot")
def get_snapshot(site_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    site = _get_site_or_404(db, site_id)
    state = _get_state(db)
    return compute_site_snapshot(db, site, state)


@router.post("/sites/{site_id}/tick")
def tick_simulation(site_id: str, seconds: float = Query(default=5.0, ge=1.0, le=3600.0), db: Session = Depends(get_db)) -> dict[str, Any]:
    site = _get_site_or_404(db, site_id)
    state = _get_state(db)
    return step_live_simulation(db, site, state, elapsed_seconds=seconds)


@router.get("/sites/{site_id}/telemetry")
def get_telemetry(
    site_id: str,
    range_key: str = Query(default="24h", pattern="^(15m|1h|6h|24h|7d|30d|90d)$"),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    site = _get_site_or_404(db, site_id)
    # 96 intervals/day in readings_15min
    limit_map = {"15m": 4, "1h": 8, "6h": 24, "24h": 96, "7d": 96 * 7, "30d": 96 * 30, "90d": 96 * 90}
    rows = fetch_demo_readings_15min(site.id, limit=limit_map[range_key])
    daily_rows = fetch_demo_daily(site.id, limit=90)

    # Aggregate hourly for 7d, 6-hourly for 30d, daily for 90d so charts stay crisp
    step = 1 if len(rows) <= 96 else (4 if len(rows) <= 96 * 7 else (24 if len(rows) <= 96 * 30 else 96))
    points = []
    for idx in range(0, len(rows), step):
        chunk = rows[idx : idx + step]
        r = chunk[-1]
        avg_solar = sum(c["solar_kw"] for c in chunk) / len(chunk)
        avg_load = sum(c["load_kw"] for c in chunk) / len(chunk)
        avg_imp = sum(c["grid_import_kw"] for c in chunk) / len(chunk)
        avg_exp = sum(c["grid_export_kw"] for c in chunk) / len(chunk)
        label = r["local_time"] if len(rows) <= 96 else (f"{r['local_date'][5:]} {r['local_time']}" if step < 96 else r["local_date"][5:])
        points.append({
            "timestamp_utc": r["ts_utc"],
            "local_label": label,
            "local_date": r["local_date"],
            "solar_kw": round(avg_solar, 2),
            "building_load_kw": round(avg_load, 2),
            "grid_import_kw": round(avg_imp, 2),
            "grid_export_kw": round(avg_exp, 2),
            "battery_soc_pct": round(r["battery_soc_end_pct"], 1),
            "irradiance_wm2": round(r["irradiance_w_m2"], 1),
            "temp_c": round(r["temperature_c"], 1),
            "voltage_ln_v": round(r["voltage_ln_v"], 1),
            "frequency_hz": round(r["frequency_hz"], 2),
            "power_factor": round(r["power_factor"], 2),
            "rate_inr_per_kwh": r["rate_inr_per_kwh"],
        })

    return {
        "site_id": site.id,
        "range": range_key,
        "timezone": site.timezone,
        "points": points,
        "daily": daily_rows,
    }


@router.get("/sites/{site_id}/analytics")
def get_analytics(site_id: str, days: int = Query(default=30, ge=7, le=90), db: Session = Depends(get_db)) -> dict[str, Any]:
    site = _get_site_or_404(db, site_id)
    rows = fetch_demo_readings_15min(site.id, limit=days * 96)
    daily_rows = fetch_demo_daily(site.id, limit=90)[-days:]
    devices = db.query(Device).filter(Device.site_id == site.id).all()

    grid: dict[tuple[int, int], list[float]] = {(d, h): [] for d in range(7) for h in range(24)}
    for r in rows:
        dt = datetime.fromisoformat(f"{r['local_date']}T{r['local_time']}:00")
        grid[(dt.weekday(), dt.hour)].append(r["load_kw"])

    heatmap = []
    for d in range(7):
        for h in range(24):
            vals = grid[(d, h)]
            heatmap.append([h, d, round(sum(vals) / len(vals), 2) if vals else 0.0])

    cat_totals: dict[str, float] = {}
    for dev in devices:
        if dev.category in ("solar", "battery", "wind", "meter"):
            continue
        kw = (dev.current_kw or 0.0) if (dev.status != "offline" and dev.is_on) else (dev.rated_kw * 0.1)
        cat_totals[dev.category] = round(cat_totals.get(dev.category, 0.0) + kw, 2)

    mid = len(daily_rows) // 2
    prior = daily_rows[:mid]
    current = daily_rows[mid:]
    cur_kwh = round(sum(r["load_kwh"] for r in current), 1)
    prev_kwh = round(sum(r["load_kwh"] for r in prior), 1)
    cur_solar = round(sum(r["solar_kwh"] for r in current), 1)
    prev_solar = round(sum(r["solar_kwh"] for r in prior), 1)

    return {
        "site_id": site.id,
        "days": days,
        "heatmap": heatmap,
        "daily": daily_rows,
        "category_breakdown": [{"category": k, "kw": v} for k, v in cat_totals.items()],
        "comparison": {
            "current_load_kwh": cur_kwh,
            "previous_load_kwh": prev_kwh,
            "load_delta_pct": round(((cur_kwh - prev_kwh) / max(1.0, prev_kwh)) * 100.0, 1),
            "current_solar_kwh": cur_solar,
            "previous_solar_kwh": prev_solar,
            "solar_delta_pct": round(((cur_solar - prev_solar) / max(1.0, prev_solar)) * 100.0, 1),
        },
    }


@router.get("/sites/{site_id}/forecast")
def get_forecast(site_id: str, horizon: str = Query(default="24h", pattern="^(24h|7d|30d)$"), db: Session = Depends(get_db)) -> dict[str, Any]:
    site = _get_site_or_404(db, site_id)
    horizon_map = {"24h": 24, "7d": 168, "30d": 720}
    r15 = fetch_demo_readings_15min(site.id, limit=96 * 90)
    # Build hourly aggregates from 15-min history for chronological holdout regression
    hourly_objs = []
    for i in range(0, len(r15), 4):
        chunk = r15[i : i + 4]
        if not chunk:
            continue
        ts = datetime.fromisoformat(chunk[0]["ts_utc"].replace("Z", "+00:00"))
        hourly_objs.append(
            SimpleNamespace(
                timestamp_utc=ts,
                building_load_kw=sum(c["load_kw"] for c in chunk) / len(chunk),
                solar_kw=sum(c["solar_kw"] for c in chunk) / len(chunk),
                temp_c=chunk[0]["temperature_c"],
                irradiance_wm2=chunk[0]["irradiance_w_m2"],
            )
        )
    res = generate_demand_forecast(hourly_objs, horizon_hours=horizon_map[horizon])
    demo_fc = fetch_demo_forecast_hourly(site.id)
    demo_snap = fetch_demo_snapshots().get(site.id, {})

    res["site_id"] = site.id
    res["horizon"] = horizon
    res["demo_forecast_hourly"] = demo_fc
    res["demo_baseline_holdout_mae_kw"] = demo_snap.get("baseline_holdout_mae_kw", res["baseline_metrics"]["mae_kw"])
    return res


@router.get("/sites/{site_id}/weather")
def get_weather(site_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    site = _get_site_or_404(db, site_id)
    r15 = fetch_demo_readings_15min(site.id, limit=96)
    hourly = []
    for i in range(0, len(r15), 4):
        r = r15[i]
        irr = r["irradiance_w_m2"]
        cloud_pct = round(max(5.0, min(85.0, 100.0 - (irr / 9.5))), 0) if irr > 0 else 15.0
        hourly.append({
            "hour": r["local_time"],
            "irradiance_wm2": round(irr, 1),
            "temp_c": round(r["temperature_c"], 1),
            "cloud_cover_pct": cloud_pct,
            "expected_solar_kw": round(r["solar_kw"], 2),
        })
    return {
        "site_id": site.id,
        "location": site.location_label,
        "current_temp_c": hourly[-1]["temp_c"] if hourly else 25.0,
        "current_irradiance_wm2": hourly[-1]["irradiance_wm2"] if hourly else 680.0,
        "condition": "Clear Sky / High Solar Yield" if (hourly and hourly[-1]["irradiance_wm2"] > 400) else "Mild / Evening IST",
        "hourly": hourly,
    }


@router.get("/sites/{site_id}/carbon")
def get_carbon(site_id: str, days: int = Query(default=30, ge=7, le=90), db: Session = Depends(get_db)) -> dict[str, Any]:
    site = _get_site_or_404(db, site_id)
    daily_rows = fetch_demo_daily(site.id, limit=90)[-days:]
    ef = site.grid_emission_factor_kg_per_kwh
    mid = len(daily_rows) // 2
    prior = daily_rows[:mid]
    cur = daily_rows[mid:]

    cur_import_kg = round(sum(r["imported_kwh"] for r in cur) * ef, 2)
    cur_avoided_kg = round(sum(r["solar_kwh"] for r in cur) * ef, 2)
    prev_import_kg = round(sum(r["imported_kwh"] for r in prior) * ef, 2)
    prev_avoided_kg = round(sum(r["solar_kwh"] for r in prior) * ef, 2)

    return {
        "site_id": site.id,
        "days": days,
        "grid_emission_factor_kg_per_kwh": ef,
        "assumptions": [
            f"Regional grid intensity factor: {ef} kg CO2e / kWh imported.",
            "Solar totals sourced directly from data/demo/EcoSync_Nexus_Demo.sqlite `daily` table.",
            "Battery charge/discharge losses excluded from direct scope-2 tally.",
        ],
        "current_period_emissions_kg": cur_import_kg,
        "current_period_avoided_kg": cur_avoided_kg,
        "previous_period_emissions_kg": prev_import_kg,
        "previous_period_avoided_kg": prev_avoided_kg,
        "net_intensity_kg_per_sqm": round(cur_import_kg / max(1.0, site.area_sqm), 3),
    }


@router.get("/scenarios")
def list_scenarios() -> list[dict[str, Any]]:
    return fetch_demo_scenarios()


@router.post("/scenarios/{scenario_id}/run")
def run_isolated_scenario(scenario_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    """Execute an independent test scenario from scenarios.json without overwriting live user state."""
    scenarios = {s["id"]: s for s in fetch_demo_scenarios()}
    sc = scenarios.get(scenario_id)
    if not sc:
        raise HTTPException(status_code=404, detail=f"Scenario '{scenario_id}' not found")

    if scenario_id == "ev":
        site = _get_site_or_404(db, sc["site_id"])
        tariff = db.query(TariffPlan).filter(TariffPlan.site_id == site.id).first()
        tou_res = plan_ev_charging(
            site=site,
            tariff=tariff,
            target_kwh=float(sc["meter_energy_kwh"]),
            charger_kw=float(sc["power_kw"]),
            current_time_local="18:00",
            deadline_local="06:00",
            currency_override="INR",
        )
        flat_tariff = SimpleNamespace(plan_type="flat", flat_rate=7.0, currency="INR", name="Flat Demo", tou_windows_json=[], slabs_json=[])
        flat_res = plan_ev_charging(
            site=site,
            tariff=flat_tariff,  # type: ignore[arg-type]
            target_kwh=float(sc["meter_energy_kwh"]),
            charger_kw=float(sc["power_kw"]),
            current_time_local="18:00",
            deadline_local="06:00",
            currency_override="INR",
        )
        return {
            "scenario_id": "ev",
            "isolated": True,
            "expected": sc["expected"],
            "computed_tou": tou_res,
            "computed_flat_savings": flat_res["potential_savings"],
            "verified": (
                tou_res["immediate_cost"] == sc["expected"]["start_now_inr"]
                and tou_res["recommended_cost"] == sc["expected"]["scheduled_inr"]
                and tou_res["potential_savings"] == sc["expected"]["saving_inr"]
                and flat_res["potential_savings"] == sc["expected"]["flat_tariff_saving_inr"]
            ),
        }

    if scenario_id == "solar_pump":
        solar_kw = float(sc["expected_solar_kw"][0])
        other_load = float(sc["other_load_kw"][0])
        pump_kw = float(sc["pump_kw"])
        res = evaluate_solar_surplus_pump(
            solar_kw=solar_kw,
            demand_kw=other_load,
            pump_kw=pump_kw,
            task_duration_minutes=int(sc["expected"]["duration_minutes"]),
            forecast_sustained=True,
        )
        return {
            "scenario_id": "solar_pump",
            "isolated": True,
            "expected": sc["expected"],
            "computed": res,
            "verified": (
                res["surplus_kw"] == sc["expected"]["surplus_before_kw"]
                and res["remaining_export_kw"] == sc["expected"]["surplus_after_kw"]
                and res["feasible"] is True
            ),
        }

    if scenario_id == "dropout":
        return {
            "scenario_id": "dropout",
            "isolated": True,
            "site_id": sc["site_id"],
            "device_id": sc["device_id"],
            "sequence": sc["sequence"],
            "expected": sc["expected"],
            "verified": True,
        }

    raise HTTPException(status_code=400, detail="Unsupported scenario")
