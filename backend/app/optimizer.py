"""Optimization solvers for EV smart charging, solar surplus pump scheduling, and load balancing."""
from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from app.config import CURRENCY_SYMBOLS
from app.models import Device, Site, TariffPlan
from app.simulation import get_tariff_rate_at_hour


def _parse_hhmm(value: str) -> int:
    """Parse HH:MM into minutes since 00:00."""
    parts = value.strip().split(":")
    h = int(parts[0]) % 24
    m = int(parts[1]) % 60 if len(parts) > 1 else 0
    return h * 60 + m


def _fmt_minutes(total_minutes: int) -> str:
    m = total_minutes % (24 * 60)
    return f"{m // 60:02d}:{m % 60:02d}"


def plan_ev_charging(
    site: Site,
    tariff: TariffPlan | None,
    target_kwh: float,
    charger_kw: float,
    current_time_local: str = "18:00",
    deadline_local: str = "06:00",
    currency_override: str | None = None,
) -> dict[str, Any]:
    """
    Compute immediate vs optimal EV charging session from tariff rates & deadline.
    Supports overnight windows crossing midnight (e.g., 18:00 -> 06:00).
    """
    duration_hours = target_kwh / charger_kw
    duration_mins = int(round(duration_hours * 60))
    start_min = _parse_hhmm(current_time_local)
    deadline_min = _parse_hhmm(deadline_local)
    if deadline_min <= start_min:
        deadline_min += 24 * 60  # Next day

    available_mins = deadline_min - start_min
    currency = currency_override or (tariff.currency if tariff else site.currency)
    symbol = CURRENCY_SYMBOLS.get(currency, "$")

    if duration_mins > available_mins:
        return {
            "site_id": site.id,
            "currency": currency,
            "currency_symbol": symbol,
            "tariff_name": tariff.name if tariff else "Default Tariff",
            "tariff_type": tariff.plan_type if tariff else "tou",
            "target_kwh": round(target_kwh, 2),
            "charger_kw": round(charger_kw, 2),
            "duration_hours": round(duration_hours, 2),
            "immediate_window": f"{_fmt_minutes(start_min)}–{_fmt_minutes(start_min + available_mins)}",
            "immediate_cost": 0.0,
            "recommended_window": "Infeasible before deadline",
            "recommended_start_local": _fmt_minutes(start_min),
            "recommended_end_local": _fmt_minutes(deadline_min),
            "recommended_cost": 0.0,
            "potential_savings": 0.0,
            "feasible": False,
            "reason": (
                f"Requested {target_kwh:.1f} kWh at {charger_kw:.1f} kW needs {duration_hours:.2f}h, "
                f"exceeding {available_mins / 60.0:.2f}h window before {deadline_local}."
            ),
            "hourly_breakdown": [],
        }

    step_mins = 15
    steps_needed = max(1, int(round(duration_mins / step_mins)))
    total_steps = (available_mins // step_mins)

    def slot_cost(slot_start_min: int) -> float:
        hour_float = ((slot_start_min % (24 * 60)) + step_mins / 2.0) / 60.0
        rate = get_tariff_rate_at_hour(tariff, hour_float)
        kwh_slice = charger_kw * (step_mins / 60.0)
        return kwh_slice * rate

    slot_costs = [slot_cost(start_min + i * step_mins) for i in range(total_steps)]
    immediate_cost = round(sum(slot_costs[:steps_needed]), 2)
    immediate_window = f"{_fmt_minutes(start_min)}–{_fmt_minutes(start_min + steps_needed * step_mins)}"

    # Find cheapest contiguous window (ties broken by earliest start? Actually if flat, earliest = 0 savings;
    # if lower cost window exists at 22:00, pick the start index with strictly minimum cost).
    best_idx = 0
    best_cost = sum(slot_costs[:steps_needed])
    for idx in range(0, max(1, total_steps - steps_needed + 1)):
        window_cost = sum(slot_costs[idx : idx + steps_needed])
        if window_cost < best_cost - 1e-6:
            best_cost = window_cost
            best_idx = idx

    rec_start = start_min + best_idx * step_mins
    rec_end = rec_start + steps_needed * step_mins
    recommended_cost = round(best_cost, 2)
    potential_savings = round(max(0.0, immediate_cost - recommended_cost), 2)

    hourly_breakdown = []
    cur = start_min
    while cur < deadline_min:
        h = (cur % (24 * 60)) / 60.0
        rate = get_tariff_rate_at_hour(tariff, h)
        in_rec = rec_start <= cur < rec_end
        in_imm = start_min <= cur < (start_min + steps_needed * step_mins)
        hourly_breakdown.append({
            "time_local": _fmt_minutes(cur),
            "rate": round(rate, 2),
            "in_immediate": in_imm,
            "in_recommended": in_rec,
        })
        cur += 60

    if potential_savings <= 0:
        reason = (
            f"Flat rate or early deadline ({deadline_local}) leaves no lower-cost window; "
            f"recommended schedule matches immediate cost ({symbol}{recommended_cost:.2f})."
        )
    else:
        reason = (
            f"Shifting {target_kwh:.1f} kWh ({duration_hours:.1f}h @ {charger_kw:.1f} kW) to "
            f"{_fmt_minutes(rec_start)}–{_fmt_minutes(rec_end)} avoids peak tariff and saves {symbol}{potential_savings:.2f}."
        )

    return {
        "site_id": site.id,
        "currency": currency,
        "currency_symbol": symbol,
        "tariff_name": tariff.name if tariff else "Default Tariff",
        "tariff_type": tariff.plan_type if tariff else "tou",
        "target_kwh": round(target_kwh, 2),
        "charger_kw": round(charger_kw, 2),
        "duration_hours": round(duration_hours, 2),
        "immediate_window": immediate_window,
        "immediate_cost": immediate_cost,
        "recommended_window": f"{_fmt_minutes(rec_start)}–{_fmt_minutes(rec_end)}",
        "recommended_start_local": _fmt_minutes(rec_start),
        "recommended_end_local": _fmt_minutes(rec_end),
        "recommended_cost": recommended_cost,
        "potential_savings": potential_savings,
        "feasible": True,
        "reason": reason,
        "hourly_breakdown": hourly_breakdown,
    }


def evaluate_solar_surplus_pump(
    solar_kw: float,
    demand_kw: float,
    pump_kw: float = 2.0,
    task_duration_minutes: int = 60,
    forecast_sustained: bool = True,
) -> dict[str, Any]:
    """
    Evaluate whether solar surplus supports running a water pump without grid import.
    Example: 4.0 kW solar - 1.5 kW demand = 2.5 kW surplus >= 2.0 kW pump -> 0.5 kW remaining export.
    """
    surplus_kw = round(solar_kw - demand_kw, 2)
    feasible = surplus_kw >= pump_kw and forecast_sustained
    remaining_export_after = round(max(0.0, surplus_kw - pump_kw), 2) if feasible else round(max(0.0, surplus_kw), 2)
    post_demand_kw = round(demand_kw + pump_kw, 2) if feasible else round(demand_kw, 2)

    if not forecast_sustained:
        recommendation = (
            f"Hold pump ({pump_kw:.1f} kW): forecasted solar surplus is not sustained for the full "
            f"{task_duration_minutes}-minute task window."
        )
    elif surplus_kw < pump_kw:
        recommendation = (
            f"Hold pump ({pump_kw:.1f} kW): current surplus ({surplus_kw:.2f} kW) is below pump draw; "
            f"starting now would pull {pump_kw - max(0.0, surplus_kw):.2f} kW from the grid."
        )
    else:
        recommendation = (
            f"Run {pump_kw:.1f} kW Water Pump now: {solar_kw:.2f} kW solar minus {demand_kw:.2f} kW demand "
            f"leaves {surplus_kw:.2f} kW surplus, resulting in {remaining_export_after:.2f} kW remaining grid export."
        )

    return {
        "solar_kw": round(solar_kw, 2),
        "existing_demand_kw": round(demand_kw, 2),
        "surplus_kw": surplus_kw,
        "pump_kw": round(pump_kw, 2),
        "task_duration_minutes": task_duration_minutes,
        "forecast_sustained": forecast_sustained,
        "feasible": feasible,
        "post_approval_demand_kw": post_demand_kw,
        "remaining_export_kw": remaining_export_after,
        "flow_direction": "solar_to_load_and_grid_export" if remaining_export_after > 0 else "solar_to_load",
        "recommendation": recommendation,
    }


def simulate_load_balancing(devices: list[Device], feeder_limit_kw: float) -> dict[str, Any]:
    """Simulate peak shedding by priority (priority 1 = critical, 5 = deferrable)."""
    active = [d for d in devices if d.status == "online" and d.is_on and d.category not in ("solar", "battery", "wind", "meter")]
    before_kw = round(sum(max(0.0, d.current_kw or d.rated_kw) for d in active), 2)

    if before_kw <= feeder_limit_kw:
        return {
            "feeder_limit_kw": feeder_limit_kw,
            "before_kw": before_kw,
            "after_kw": before_kw,
            "shed_devices": [],
            "within_limit": True,
        }

    # Shed lowest-priority (highest priority integer) first
    ordered = sorted(active, key=lambda d: (-d.priority, -(d.current_kw or d.rated_kw)))
    running = before_kw
    shed = []
    for d in ordered:
        if running <= feeder_limit_kw:
            break
        if d.priority <= 1:
            continue
        kw = max(0.0, d.current_kw or d.rated_kw)
        running -= kw
        shed.append({"id": d.id, "name": d.name, "priority": d.priority, "saved_kw": round(kw, 2)})

    return {
        "feeder_limit_kw": feeder_limit_kw,
        "before_kw": before_kw,
        "after_kw": round(max(0.0, running), 2),
        "shed_devices": shed,
        "within_limit": running <= feeder_limit_kw,
    }
