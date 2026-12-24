"""Billing, tariffs, EV charging, solar pump, battery, microgrid, P2P trading, load balancing, and goals routes."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.config import CURRENCY_SYMBOLS, convert_currency
from app.database import get_db
from app.demo_store import fetch_demo_daily, fetch_demo_snapshots
from app.models import (
    ActivityLog,
    AppState,
    BillRecord,
    Device,
    EnergyGoal,
    EnergyTradeOffer,
    EvSchedule,
    Site,
    TariffPlan,
)
from app.optimizer import evaluate_solar_surplus_pump, plan_ev_charging, simulate_load_balancing
from app.schemas import EvApproveRequest, EvPlanRequest, SolarSurplusRequest, TariffUpdateRequest
from app.simulation import compute_site_snapshot, get_effective_currency

router = APIRouter(prefix="/api", tags=["energy"])


def _state_and_site(db: Session, site_id: str) -> tuple[AppState, Site]:
    sid = "office" if site_id == "commercial" else site_id
    state = db.query(AppState).filter(AppState.id == 1).first()
    site = db.query(Site).filter(Site.id == sid).first()
    if not site or not state:
        raise HTTPException(status_code=404, detail="Site or state not found")
    return state, site


@router.get("/sites/{site_id}/bills")
def get_bills(site_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    state, site = _state_and_site(db, site_id)
    eff_cur = get_effective_currency(site, state)
    sym = CURRENCY_SYMBOLS.get(eff_cur, "₹")

    daily_rows = fetch_demo_daily(site.id, limit=90)
    dec_rows = [r for r in daily_rows if r["local_date"].startswith("2026-12")]
    demo_snap = fetch_demo_snapshots().get(site.id, {})

    dec_cost_23 = float(demo_snap.get("december_cost_through_23_inr", sum(r["import_cost_inr"] for r in dec_rows)))
    dec_est = float(demo_snap.get("december_run_rate_estimate_inr", round((dec_cost_23 / 23.0) * 31.0, 2)))

    last_30 = daily_rows[-30:]
    projected = {
        "total_import_kwh": round(sum(r["imported_kwh"] for r in last_30), 2),
        "total_export_kwh": round(sum(r["exported_kwh"] for r in last_30), 2),
        "total_load_kwh": round(sum(r["load_kwh"] for r in last_30), 2),
        "total_solar_kwh": round(sum(r["solar_kwh"] for r in last_30), 2),
        "energy_charge": convert_currency(dec_est, "INR", eff_cur),
        "december_cost_through_23": convert_currency(dec_cost_23, "INR", eff_cur),
        "feed_in_credit": 0.0,
        "fixed_charge": 0.0,
        "net_amount": convert_currency(dec_est, "INR", eff_cur),
    }

    past = db.query(BillRecord).filter(BillRecord.site_id == site.id).order_by(BillRecord.issued_utc.desc()).all()
    past_out = [
        {
            "id": b.id,
            "period_label": b.period_label,
            "total_kwh": b.total_kwh,
            "solar_offset_kwh": b.solar_offset_kwh,
            "energy_charge": convert_currency(b.energy_charge, b.currency, eff_cur),
            "fixed_charge": convert_currency(b.fixed_charge, b.currency, eff_cur),
            "feed_in_credit": convert_currency(b.feed_in_credit, b.currency, eff_cur),
            "net_amount": convert_currency(b.net_amount, b.currency, eff_cur),
            "currency": eff_cur,
            "currency_symbol": sym,
            "status": b.status,
        }
        for b in past
    ]
    return {
        "site_id": site.id,
        "currency": eff_cur,
        "currency_symbol": sym,
        "projected": projected,
        "running_cost_today": convert_currency(round(dec_cost_23 / 23.0, 2), "INR", eff_cur),
        "past_bills": past_out,
    }


@router.get("/sites/{site_id}/tariffs")
def get_tariffs(site_id: str, db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    _, site = _state_and_site(db, site_id)
    plans = db.query(TariffPlan).filter(TariffPlan.site_id == site.id).all()
    return [
        {
            "id": p.id,
            "site_id": p.site_id,
            "name": p.name,
            "plan_type": p.plan_type,
            "currency": p.currency,
            "currency_symbol": CURRENCY_SYMBOLS.get(p.currency, "₹"),
            "flat_rate": p.flat_rate,
            "feed_in_rate": p.feed_in_rate,
            "fixed_monthly_charge": p.fixed_monthly_charge,
            "tou_windows_json": p.tou_windows_json,
            "slabs_json": p.slabs_json,
            "is_active": p.is_active,
        }
        for p in plans
    ]


@router.patch("/tariffs/{tariff_id}")
def update_tariff(tariff_id: str, payload: TariffUpdateRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    plan = db.query(TariffPlan).filter(TariffPlan.id == tariff_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Tariff plan not found")
    for field, val in payload.model_dump(exclude_none=True).items():
        setattr(plan, field, val)
    db.add(ActivityLog(site_id=plan.site_id, actor_role="admin", actor_name="Operator", action="TARIFF_UPDATED", target=plan.name, details_json={"plan_type": plan.plan_type}))
    db.commit()
    return get_tariffs(plan.site_id, db)[0]


@router.post("/ev/plan")
def compute_ev_plan(payload: EvPlanRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    _, site = _state_and_site(db, payload.site_id)
    tariff = (
        db.query(TariffPlan).filter(TariffPlan.id == payload.tariff_plan_id).first()
        if payload.tariff_plan_id
        else db.query(TariffPlan).filter(TariffPlan.site_id == site.id, TariffPlan.is_active.is_(True)).first()
    )
    return plan_ev_charging(
        site=site,
        tariff=tariff,
        target_kwh=payload.target_kwh,
        charger_kw=payload.charger_kw,
        current_time_local=payload.current_time_local,
        deadline_local=payload.deadline_local,
    )


@router.get("/ev/schedules/{site_id}")
def list_ev_schedules(site_id: str, db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    _, site = _state_and_site(db, site_id)
    rows = db.query(EvSchedule).filter(EvSchedule.site_id == site.id).order_by(EvSchedule.created_utc.desc()).all()
    return [
        {
            "id": r.id,
            "site_id": r.site_id,
            "device_id": r.device_id,
            "target_kwh": r.target_kwh,
            "charger_kw": r.charger_kw,
            "start_time_local": r.start_time_local,
            "end_time_local": r.end_time_local,
            "deadline_local": r.deadline_local,
            "immediate_cost": r.immediate_cost,
            "scheduled_cost": r.scheduled_cost,
            "savings": r.savings,
            "currency": r.currency,
            "currency_symbol": CURRENCY_SYMBOLS.get(r.currency, "₹"),
            "status": r.status,
            "created_utc": r.created_utc.isoformat(),
        }
        for r in rows
    ]


@router.post("/ev/approve")
def approve_ev_schedule(payload: EvApproveRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    _, site = _state_and_site(db, payload.site_id)
    ev_dev = (
        db.query(Device).filter(Device.id == payload.device_id).first()
        if payload.device_id
        else db.query(Device).filter(Device.site_id == site.id, Device.category == "ev").first()
    )
    sched_id = f"{site.id}-ev-{int(datetime.now(timezone.utc).timestamp() * 1000) % 100000}"
    sched = EvSchedule(
        id=sched_id,
        site_id=site.id,
        device_id=ev_dev.id if ev_dev else None,
        target_kwh=payload.target_kwh,
        charger_kw=payload.charger_kw,
        start_time_local=payload.start_time_local,
        end_time_local=payload.end_time_local,
        deadline_local=payload.deadline_local,
        immediate_cost=payload.immediate_cost,
        scheduled_cost=payload.scheduled_cost,
        savings=payload.savings,
        currency=site.currency,
        status="approved",
    )
    db.add(sched)
    if ev_dev:
        ev_dev.mode = "Scheduled"
        ev_dev.schedule_json = {"start": payload.start_time_local, "end": payload.end_time_local, "target_kwh": payload.target_kwh}
        ev_dev.telemetry_note = f"Scheduled {payload.start_time_local}–{payload.end_time_local} · {payload.charger_kw} kW"
    db.add(ActivityLog(site_id=site.id, actor_role="admin", actor_name="Operator", action="EV_SCHEDULE_APPROVED", target=ev_dev.name if ev_dev else "EV Charger", details_json={"window": f"{payload.start_time_local}-{payload.end_time_local}", "savings": payload.savings}))
    db.commit()
    return {"status": "approved", "id": sched.id}


@router.post("/ev/schedules/{schedule_id}/cancel")
def cancel_ev_schedule(schedule_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    sched = db.query(EvSchedule).filter(EvSchedule.id == schedule_id).first()
    if not sched:
        raise HTTPException(status_code=404, detail="EV schedule not found")
    sched.status = "cancelled"
    if sched.device_id:
        ev_dev = db.query(Device).filter(Device.id == sched.device_id).first()
        if ev_dev:
            ev_dev.mode = "Eco-Smart"
            ev_dev.telemetry_note = "Schedule cancelled · Standby"
    db.add(ActivityLog(site_id=sched.site_id, actor_role="admin", actor_name="Operator", action="EV_SCHEDULE_CANCELLED", target=schedule_id, details_json={}))
    db.commit()
    return {"status": "cancelled", "id": schedule_id}


@router.post("/solar/surplus")
def check_solar_surplus(payload: SolarSurplusRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    _state_and_site(db, payload.site_id)
    solar_kw = payload.solar_kw if payload.solar_kw is not None else 4.0
    demand_kw = payload.demand_kw if payload.demand_kw is not None else 1.5
    return evaluate_solar_surplus_pump(
        solar_kw=solar_kw,
        demand_kw=demand_kw,
        pump_kw=payload.pump_kw,
        task_duration_minutes=payload.task_duration_minutes,
        forecast_sustained=payload.forecast_sustained,
    )


@router.post("/solar/pump/approve")
def approve_solar_pump(payload: SolarSurplusRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    _, site = _state_and_site(db, payload.site_id)
    pump = db.query(Device).filter(Device.site_id == site.id, Device.category == "water_pump").first()
    if pump:
        pump.is_on = True
        pump.status = "online"
        pump.current_kw = payload.pump_kw
        pump.mode = "Solar-Surplus"
        pump.telemetry_note = f"Running on solar surplus ({payload.pump_kw:.2f} kW)"
    eval_res = evaluate_solar_surplus_pump(
        solar_kw=payload.solar_kw if payload.solar_kw is not None else 4.0,
        demand_kw=payload.demand_kw if payload.demand_kw is not None else 1.5,
        pump_kw=payload.pump_kw,
        task_duration_minutes=payload.task_duration_minutes,
        forecast_sustained=payload.forecast_sustained,
    )
    db.add(ActivityLog(site_id=site.id, actor_role="admin", actor_name="Operator", action="SOLAR_PUMP_APPROVED", target=pump.name if pump else "Water Pump", details_json=eval_res))
    db.commit()
    return {"status": "approved", "evaluation": eval_res, "device_id": pump.id if pump else None}


class BatteryUpdate(BaseModel):
    battery_reserve_pct: float = Field(ge=5, le=80)
    battery_max_rate_kw: float | None = Field(default=None, gt=0)


@router.patch("/sites/{site_id}/battery")
def update_battery(site_id: str, payload: BatteryUpdate, db: Session = Depends(get_db)) -> dict[str, Any]:
    _, site = _state_and_site(db, site_id)
    site.battery_reserve_pct = payload.battery_reserve_pct
    if payload.battery_max_rate_kw is not None:
        site.battery_max_rate_kw = payload.battery_max_rate_kw
    db.add(ActivityLog(site_id=site.id, actor_role="admin", actor_name="Operator", action="BATTERY_RESERVE_UPDATED", target=site.name, details_json={"reserve_pct": payload.battery_reserve_pct}))
    db.commit()
    return {"site_id": site.id, "battery_reserve_pct": site.battery_reserve_pct, "battery_max_rate_kw": site.battery_max_rate_kw, "battery_soc_pct": site.battery_soc_pct, "battery_capacity_kwh": site.battery_capacity_kwh}


@router.get("/sites/{site_id}/microgrid")
def get_microgrid_status(site_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    state, site = _state_and_site(db, site_id)
    all_sites = db.query(Site).all()

    contributions = []
    total_gen = 0.0
    total_load = 0.0
    for s in all_sites:
        snap = compute_site_snapshot(db, s, state)
        total_gen += snap["solar_kw"]
        total_load += snap["building_load_kw"]
        contributions.append({
            "site_id": s.id,
            "name": s.name,
            "solar_kw": snap["solar_kw"],
            "load_kw": snap["building_load_kw"],
            "net_export_kw": round(snap["grid_export_kw"] - snap["grid_import_kw"], 2),
            "battery_soc_pct": snap["battery_soc_pct"],
        })
    return {
        "active_site_id": site.id,
        "community_generation_kw": round(total_gen, 2),
        "community_demand_kw": round(total_load, 2),
        "community_net_kw": round(total_gen - total_load, 2),
        "frequency_hz": 50.00,
        "contributions": contributions,
    }


class TradeCreate(BaseModel):
    peer_name: str = Field(min_length=2, max_length=128)
    side: str = Field(pattern="^(sell|buy)$")
    energy_kwh: float = Field(gt=0, le=5000)
    price_per_kwh: float = Field(gt=0, le=100)


@router.get("/sites/{site_id}/trades")
def list_trades(site_id: str, db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    _, site = _state_and_site(db, site_id)
    rows = db.query(EnergyTradeOffer).filter(EnergyTradeOffer.site_id == site.id).order_by(EnergyTradeOffer.created_utc.desc()).all()
    return [
        {
            "id": r.id,
            "site_id": r.site_id,
            "peer_name": r.peer_name,
            "side": r.side,
            "energy_kwh": r.energy_kwh,
            "price_per_kwh": r.price_per_kwh,
            "currency": r.currency,
            "currency_symbol": CURRENCY_SYMBOLS.get(r.currency, "₹"),
            "status": r.status,
            "created_utc": r.created_utc.isoformat(),
        }
        for r in rows
    ]


@router.post("/sites/{site_id}/trades")
def create_trade(site_id: str, payload: TradeCreate, db: Session = Depends(get_db)) -> dict[str, Any]:
    _, site = _state_and_site(db, site_id)
    offer = EnergyTradeOffer(
        id=f"{site.id}-tr-{int(datetime.now(timezone.utc).timestamp() * 1000) % 100000}",
        site_id=site.id,
        peer_name=payload.peer_name,
        side=payload.side,
        energy_kwh=payload.energy_kwh,
        price_per_kwh=payload.price_per_kwh,
        currency=site.currency,
        status="open",
    )
    db.add(offer)
    db.add(ActivityLog(site_id=site.id, actor_role="admin", actor_name="Operator", action="P2P_OFFER_CREATED", target=payload.peer_name, details_json=payload.model_dump()))
    db.commit()
    return list_trades(site.id, db)[0]


@router.post("/trades/{trade_id}/match")
def match_trade(trade_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    t = db.query(EnergyTradeOffer).filter(EnergyTradeOffer.id == trade_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Trade offer not found")
    t.status = "matched"
    t.matched_utc = datetime.now(timezone.utc)
    db.add(ActivityLog(site_id=t.site_id, actor_role="admin", actor_name="Operator", action="P2P_TRADE_MATCHED", target=t.peer_name, details_json={"kwh": t.energy_kwh, "price": t.price_per_kwh}))
    db.commit()
    return {"id": t.id, "status": t.status}


@router.post("/trades/{trade_id}/cancel")
def cancel_trade(trade_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    t = db.query(EnergyTradeOffer).filter(EnergyTradeOffer.id == trade_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Trade offer not found")
    t.status = "cancelled"
    db.add(ActivityLog(site_id=t.site_id, actor_role="admin", actor_name="Operator", action="P2P_TRADE_CANCELLED", target=t.peer_name, details_json={}))
    db.commit()
    return {"id": t.id, "status": t.status}


@router.get("/sites/{site_id}/load-balancing")
def get_load_balancing(site_id: str, feeder_limit_kw: float | None = Query(default=None), db: Session = Depends(get_db)) -> dict[str, Any]:
    _, site = _state_and_site(db, site_id)
    limit = feeder_limit_kw if feeder_limit_kw is not None else site.feeder_limit_kw
    devices = db.query(Device).filter(Device.site_id == site.id).all()
    return simulate_load_balancing(devices, limit)


class GoalCreate(BaseModel):
    name: str = Field(min_length=2, max_length=128)
    goal_type: str
    target_value: float = Field(gt=0)
    unit: str


@router.get("/sites/{site_id}/goals")
def list_goals(site_id: str, db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    state, site = _state_and_site(db, site_id)
    snap = compute_site_snapshot(db, site, state)
    goals = db.query(EnergyGoal).filter(EnergyGoal.site_id == site.id).all()
    out = []
    for g in goals:
        if g.goal_type == "grid_independence":
            current = snap["grid_independence_pct"]
            pct = min(100.0, round((current / max(1.0, g.target_value)) * 100.0, 1))
        elif g.goal_type == "monthly_cost":
            current = snap["est_monthly_bill"]
            pct = min(100.0, round((max(0.0, g.target_value - current) / max(1.0, g.target_value)) * 100.0, 1)) if current <= g.target_value else 100.0
        else:
            current = snap["carbon_saved_kg"]
            pct = min(100.0, round((current / max(1.0, g.target_value)) * 100.0, 1))
        out.append({
            "id": g.id,
            "name": g.name,
            "goal_type": g.goal_type,
            "target_value": g.target_value,
            "current_value": current,
            "unit": g.unit,
            "progress_pct": pct,
            "period": g.period,
        })
    return out


@router.post("/sites/{site_id}/goals")
def create_goal(site_id: str, payload: GoalCreate, db: Session = Depends(get_db)) -> dict[str, Any]:
    _, site = _state_and_site(db, site_id)
    g = EnergyGoal(
        id=f"{site.id}-goal-{int(datetime.now(timezone.utc).timestamp() * 1000) % 100000}",
        site_id=site.id,
        name=payload.name,
        goal_type=payload.goal_type,
        target_value=payload.target_value,
        unit=payload.unit,
        period="monthly",
    )
    db.add(g)
    db.commit()
    return {"id": g.id, "name": g.name}
