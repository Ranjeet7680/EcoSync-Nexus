"""Core energy balance, tariff evaluation, timezone formatting, and live simulation engine."""
from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.config import CURRENCY_SYMBOLS, convert_currency
from app.demo_store import fetch_demo_daily, fetch_demo_snapshots
from app.models import AppState, Device, Site, TariffPlan


@dataclass
class BalanceResult:
    solar_kw: float
    building_load_kw: float
    battery_charge_kw: float
    battery_discharge_kw: float
    grid_import_kw: float
    grid_export_kw: float
    next_soc_pct: float
    balance_error_kw: float


def solve_power_balance(
    solar_kw: float,
    building_load_kw: float,
    battery_soc_pct: float,
    battery_capacity_kwh: float,
    reserve_pct: float,
    max_rate_kw: float,
    dt_hours: float = 0.0,
    desired_battery_kw: float | None = None,
    ceiling_pct: float = 95.0,
    efficiency: float = 0.95,
) -> BalanceResult:
    """
    Enforce exact AC-side power balance at every time step:
    solar + grid_import + battery_discharge == building_load + battery_charge + grid_export
    Respects battery capacity bounds (15%..95%), charge/discharge rate limits, and 95% efficiency.
    """
    solar = max(0.0, round(solar_kw, 4))
    load = max(0.0, round(building_load_kw, 4))
    soc = max(0.0, min(100.0, battery_soc_pct))
    cap = max(1.0, battery_capacity_kwh)

    net = solar - load
    charge_kw = 0.0
    discharge_kw = 0.0

    if desired_battery_kw is not None:
        if desired_battery_kw > 0 and soc < ceiling_pct:
            charge_kw = min(desired_battery_kw, max_rate_kw, max(0.0, net) if net > 0 else max_rate_kw)
        elif desired_battery_kw < 0 and soc > reserve_pct:
            discharge_kw = min(abs(desired_battery_kw), max_rate_kw)
    else:
        if net > 0 and soc < ceiling_pct:
            max_energy_room = ((ceiling_pct - soc) / 100.0) * cap / max(0.1, efficiency)
            rate_cap = max_rate_kw if dt_hours <= 0 else min(max_rate_kw, max_energy_room / max(dt_hours, 1e-4))
            charge_kw = min(net, rate_cap)
        elif net < 0 and soc > reserve_pct:
            avail_energy = ((soc - reserve_pct) / 100.0) * cap * efficiency
            rate_cap = max_rate_kw if dt_hours <= 0 else min(max_rate_kw, avail_energy / max(dt_hours, 1e-4))
            discharge_kw = min(abs(net), rate_cap)

    charge_kw = round(max(0.0, charge_kw), 4)
    discharge_kw = round(max(0.0, discharge_kw), 4)

    residual = solar + discharge_kw - load - charge_kw
    if residual >= 0:
        grid_export_kw = round(residual, 4)
        grid_import_kw = 0.0
    else:
        grid_import_kw = round(abs(residual), 4)
        grid_export_kw = 0.0

    next_soc = soc
    if dt_hours > 0:
        delta_kwh = (charge_kw * efficiency - discharge_kw / max(0.1, efficiency)) * dt_hours
        next_soc = max(reserve_pct, min(ceiling_pct, soc + (delta_kwh / cap) * 100.0))

    lhs = solar + grid_import_kw + discharge_kw
    rhs = load + charge_kw + grid_export_kw
    error = round(abs(lhs - rhs), 6)

    return BalanceResult(
        solar_kw=round(solar, 2),
        building_load_kw=round(load, 2),
        battery_charge_kw=round(charge_kw, 2),
        battery_discharge_kw=round(discharge_kw, 2),
        grid_import_kw=round(grid_import_kw, 2),
        grid_export_kw=round(grid_export_kw, 2),
        next_soc_pct=round(next_soc, 2),
        balance_error_kw=error,
    )


def get_tariff_rate_at_hour(plan: TariffPlan | None, hour: float, monthly_kwh: float = 300.0) -> float:
    """Resolve effective rate per kWh for TOU (supports midnight wrap), flat, or slab plans."""
    if not plan:
        return 7.0
    if plan.plan_type == "flat":
        return float(plan.flat_rate)
    if plan.plan_type == "slab":
        slabs = sorted(plan.slabs_json or [], key=lambda s: float(s.get("up_to_kwh", 999999)))
        for slab in slabs:
            limit = slab.get("up_to_kwh")
            if limit is None or monthly_kwh <= float(limit):
                return float(slab.get("rate", plan.flat_rate))
        return float(slabs[-1]["rate"]) if slabs else float(plan.flat_rate)

    h = hour % 24.0
    for win in plan.tou_windows_json or []:
        start = float(win.get("start_hour", 0))
        end = float(win.get("end_hour", 24))
        rate = float(win.get("rate", plan.flat_rate))
        if start < end:
            if start <= h < end:
                return rate
        elif start > end:
            if h >= start or h < end:
                return rate
        else:
            return rate
    return float(plan.flat_rate)


def format_local_time(utc_dt: datetime, tz_name: str) -> str:
    try:
        tz = ZoneInfo(tz_name)
    except Exception:
        tz = timezone.utc
    if utc_dt.tzinfo is None:
        utc_dt = utc_dt.replace(tzinfo=timezone.utc)
    return utc_dt.astimezone(tz).strftime("%Y-%m-%d %H:%M %Z")


def get_effective_currency(site: Site, state: AppState) -> str:
    if state.display_currency and state.display_currency != "SITE":
        return state.display_currency
    return site.currency


def compute_site_snapshot(db: Session, site: Site, state: AppState) -> dict[str, Any]:
    """Compute site snapshot grounded in EcoSync_Nexus_Demo.sqlite dashboard_snapshot + live device overlay."""
    devices = db.query(Device).filter(Device.site_id == site.id).all()
    tariff = (
        db.query(TariffPlan)
        .filter(TariffPlan.site_id == site.id, TariffPlan.is_active.is_(True))
        .first()
    )
    eff_currency = get_effective_currency(site, state)
    symbol = CURRENCY_SYMBOLS.get(eff_currency, "₹")

    now_utc = state.demo_clock_utc or datetime.now(timezone.utc)
    if now_utc.tzinfo is None:
        now_utc = now_utc.replace(tzinfo=timezone.utc)

    try:
        tz = ZoneInfo(site.timezone)
    except Exception:
        tz = timezone.utc
    local_dt = now_utc.astimezone(tz)
    local_hour = local_dt.hour + local_dt.minute / 60.0

    demo_snaps = fetch_demo_snapshots()
    demo_snap = demo_snaps.get(site.id, {})
    daily_rows = fetch_demo_daily(site.id, limit=90)

    # Calculate 30-day grid independence and carbon avoided from real daily history
    last_30_daily = daily_rows[-30:] if len(daily_rows) >= 30 else daily_rows
    total_load_30d = sum(r["load_kwh"] for r in last_30_daily)
    total_import_30d = sum(r["imported_kwh"] for r in last_30_daily)
    total_solar_30d = sum(r["solar_kwh"] for r in last_30_daily)

    grid_ind_30d = demo_snap.get(
        "grid_independence_last_30d_pct",
        round(max(0.0, 100.0 * (1.0 - total_import_30d / max(1.0, total_load_30d))), 2),
    )
    dec_cost_23 = float(demo_snap.get("december_cost_through_23_inr", 773.02))
    dec_run_rate = float(demo_snap.get("december_run_rate_estimate_inr", round((dec_cost_23 / 23.0) * 31.0, 2)))
    carbon_saved_kg = round(total_solar_30d * site.grid_emission_factor_kg_per_kwh, 1)

    online_devices = [d for d in devices if d.status != "offline"]
    unavailable_devices = [d for d in devices if d.status == "offline"]

    active_rate = get_tariff_rate_at_hour(tariff, local_hour, monthly_kwh=total_import_30d)
    active_rate_converted = convert_currency(active_rate, tariff.currency if tariff else site.currency, eff_currency)

    # Savings from solar self-consumption (total_solar - exported) * average tariff
    total_export_30d = sum(r["exported_kwh"] for r in last_30_daily)
    self_consumed_kwh = max(0.0, total_solar_30d - total_export_30d)
    arbitrage_saved_inr = round(self_consumed_kwh * 7.0, 2)

    pv_solar_kw = sum(max(0.0, d.current_kw or 0.0) for d in online_devices if d.category == "solar" and d.is_on and d.current_kw is not None)
    wind_kw = sum(max(0.0, d.current_kw or 0.0) for d in online_devices if d.category == "wind" and d.is_on and d.current_kw is not None)
    ev_load_kw = sum(max(0.0, d.current_kw or 0.0) for d in online_devices if d.category == "ev" and d.is_on and d.current_kw is not None)
    wind_speed_ms = round(3.8 + 1.8 * math.sin((local_hour + 2.0) * math.pi / 12.0), 1)
    battery_loss_kw = lambda chg, dis: round(chg * 0.05 + dis * (1.0 / 0.95 - 1.0), 3)

    if state.mode == "reference" and demo_snap:
        solar_kw = float(demo_snap["solar_kw"])
        load_kw = float(demo_snap["load_kw"])
        batt_chg = float(demo_snap["battery_charge_kw"])
        batt_dis = float(demo_snap["battery_discharge_kw"])
        grid_imp = float(demo_snap["grid_import_kw"])
        grid_exp = float(demo_snap["grid_export_kw"])
        soc_pct = float(demo_snap["battery_soc_pct"])
        stored_kwh = round((soc_pct / 100.0) * site.battery_capacity_kwh, 2)
        lhs = solar_kw + wind_kw + grid_imp + batt_dis
        rhs = load_kw + batt_chg + grid_exp
        return {
            "site_id": site.id,
            "mode": "reference",
            "timestamp_utc": now_utc,
            "local_time_str": format_local_time(now_utc, site.timezone),
            "timezone": site.timezone,
            "currency": eff_currency,
            "currency_symbol": symbol,
            "solar_kw": solar_kw,
            "wind_kw": round(wind_kw, 2),
            "wind_speed_ms": wind_speed_ms,
            "ev_load_kw": round(ev_load_kw, 2),
            "building_load_kw": load_kw,
            "battery_charge_kw": batt_chg,
            "battery_discharge_kw": batt_dis,
            "grid_import_kw": grid_imp,
            "grid_export_kw": grid_exp,
            "conversion_loss_kw": battery_loss_kw(batt_chg, batt_dis),
            "power_balance_error_kw": round(abs(lhs - rhs), 6),
            "battery_soc_pct": soc_pct,
            "battery_stored_kwh": stored_kwh,
            "battery_reserve_pct": site.battery_reserve_pct,
            "grid_independence_pct": float(grid_ind_30d),
            "grid_independence_period_label": "Last 30 complete days",
            "est_monthly_bill": convert_currency(dec_run_rate, "INR", eff_currency),
            "ai_arbitrage_saved": convert_currency(arbitrage_saved_inr, "INR", eff_currency),
            "carbon_saved_kg": carbon_saved_kg,
            "online_devices_count": len(online_devices),
            "total_devices_count": len(devices),
            "unavailable_devices_count": len(unavailable_devices),
            "active_tariff_rate": active_rate_converted,
        }

    # LIVE MODE: derive load & solar from active devices in overlay DB
    load_devices = [
        d for d in online_devices
        if d.category not in ("solar", "battery", "wind", "meter") and d.is_on and d.current_kw is not None
    ]
    building_load_kw = sum(max(0.0, d.current_kw or 0.0) for d in load_devices)

    solar_devices = [d for d in online_devices if d.category in ("solar", "wind") and d.is_on and d.current_kw is not None]
    if solar_devices:
        solar_kw = pv_solar_kw
    else:
        sun_factor = max(0.0, math.sin(math.pi * (local_hour - 6.0) / 12.0)) if 6.0 <= local_hour <= 18.0 else 0.0
        solar_kw = site.solar_capacity_kw * 0.78 * sun_factor

    batt_dev = next((d for d in online_devices if d.category == "battery"), None)
    desired_batt = float(batt_dev.current_kw) if (batt_dev and batt_dev.current_kw) else None

    balance = solve_power_balance(
        solar_kw=solar_kw + wind_kw,
        building_load_kw=building_load_kw,
        battery_soc_pct=site.battery_soc_pct,
        battery_capacity_kwh=site.battery_capacity_kwh,
        reserve_pct=site.battery_reserve_pct,
        max_rate_kw=site.battery_max_rate_kw,
        dt_hours=0.0,
        desired_battery_kw=desired_batt,
        ceiling_pct=95.0,
        efficiency=0.95,
    )

    battery_stored_kwh = round((site.battery_soc_pct / 100.0) * site.battery_capacity_kwh, 2)

    return {
        "site_id": site.id,
        "mode": state.mode,
        "timestamp_utc": now_utc,
        "local_time_str": format_local_time(now_utc, site.timezone),
        "timezone": site.timezone,
        "currency": eff_currency,
        "currency_symbol": symbol,
        "solar_kw": round(solar_kw, 2),
        "wind_kw": round(wind_kw, 2),
        "wind_speed_ms": wind_speed_ms,
        "ev_load_kw": round(ev_load_kw, 2),
        "building_load_kw": balance.building_load_kw,
        "battery_charge_kw": balance.battery_charge_kw,
        "battery_discharge_kw": balance.battery_discharge_kw,
        "grid_import_kw": balance.grid_import_kw,
        "grid_export_kw": balance.grid_export_kw,
        "conversion_loss_kw": battery_loss_kw(balance.battery_charge_kw, balance.battery_discharge_kw),
        "power_balance_error_kw": balance.balance_error_kw,
        "battery_soc_pct": round(site.battery_soc_pct, 1),
        "battery_stored_kwh": battery_stored_kwh,
        "battery_reserve_pct": site.battery_reserve_pct,
        "grid_independence_pct": float(grid_ind_30d),
        "grid_independence_period_label": "Last 30 complete days",
        "est_monthly_bill": convert_currency(dec_run_rate, "INR", eff_currency),
        "ai_arbitrage_saved": convert_currency(arbitrage_saved_inr, "INR", eff_currency),
        "carbon_saved_kg": carbon_saved_kg,
        "online_devices_count": len(online_devices),
        "total_devices_count": len(devices),
        "unavailable_devices_count": len(unavailable_devices),
        "active_tariff_rate": active_rate_converted,
    }


def step_live_simulation(db: Session, site: Site, state: AppState, elapsed_seconds: float = 5.0) -> dict[str, Any]:
    """Advance simulation by elapsed_seconds while preserving battery bounds & power balance."""
    if state.mode == "reference":
        return compute_site_snapshot(db, site, state)

    dt_hours = max(0.0, elapsed_seconds) / 3600.0
    now_utc = (state.demo_clock_utc or datetime.now(timezone.utc)) + timedelta(seconds=elapsed_seconds)
    if now_utc.tzinfo is None:
        now_utc = now_utc.replace(tzinfo=timezone.utc)
    state.demo_clock_utc = now_utc

    devices = db.query(Device).filter(Device.site_id == site.id, Device.status != "offline").all()
    load_kw = sum(
        max(0.0, d.current_kw or 0.0)
        for d in devices
        if d.category not in ("solar", "battery", "wind", "meter") and d.is_on
    )
    solar_kw = sum(
        max(0.0, d.current_kw or 0.0)
        for d in devices
        if d.category in ("solar", "wind") and d.is_on
    )
    batt_dev = next((d for d in devices if d.category == "battery"), None)
    desired_batt = float(batt_dev.current_kw) if (batt_dev and batt_dev.current_kw) else None

    balance = solve_power_balance(
        solar_kw=solar_kw,
        building_load_kw=load_kw,
        battery_soc_pct=site.battery_soc_pct,
        battery_capacity_kwh=site.battery_capacity_kwh,
        reserve_pct=site.battery_reserve_pct,
        max_rate_kw=site.battery_max_rate_kw,
        dt_hours=dt_hours,
        desired_battery_kw=desired_batt,
        ceiling_pct=95.0,
        efficiency=0.95,
    )
    site.battery_soc_pct = balance.next_soc_pct
    db.commit()
    return compute_site_snapshot(db, site, state)
