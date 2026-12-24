"""Automation rules, anomaly resolution, Nexus AI assistant, and optimization queue routes."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.ai_assistant import answer_nexus_ai
from app.config import CURRENCY_SYMBOLS, convert_currency
from app.database import get_db
from app.models import (
    ActivityLog,
    AnomalyAlert,
    AppState,
    AutomationRule,
    Device,
    EvSchedule,
    OptimizationProposal,
    Site,
)
from app.schemas import AutomationRuleCreate, NexusChatRequest
from app.simulation import compute_site_snapshot, get_effective_currency

router = APIRouter(prefix="/api", tags=["automation-ai"])


@router.get("/sites/{site_id}/automation")
def list_rules(site_id: str, db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    rules = db.query(AutomationRule).filter(AutomationRule.site_id == site_id).all()
    return [
        {
            "id": r.id,
            "site_id": r.site_id,
            "name": r.name,
            "trigger_metric": r.trigger_metric,
            "operator": r.operator,
            "threshold": r.threshold,
            "action_device_id": r.action_device_id,
            "action_type": r.action_type,
            "schedule_window": r.schedule_window,
            "enabled": r.enabled,
            "trigger_count": r.trigger_count,
            "last_triggered_utc": r.last_triggered_utc.isoformat() if r.last_triggered_utc else None,
        }
        for r in rules
    ]


@router.post("/sites/{site_id}/automation")
def create_rule(site_id: str, payload: AutomationRuleCreate, db: Session = Depends(get_db)) -> dict[str, Any]:
    rule = AutomationRule(
        id=f"{site_id}-rule-{int(datetime.now(timezone.utc).timestamp() * 1000) % 100000}",
        site_id=site_id,
        name=payload.name,
        trigger_metric=payload.trigger_metric,
        operator=payload.operator,
        threshold=payload.threshold,
        action_device_id=payload.action_device_id,
        action_type=payload.action_type,
        schedule_window=payload.schedule_window,
        enabled=payload.enabled,
    )
    db.add(rule)
    db.add(ActivityLog(site_id=site_id, actor_role="admin", actor_name="Operator", action="RULE_CREATED", target=rule.name, details_json=payload.model_dump()))
    db.commit()
    return list_rules(site_id, db)[-1]


class RulePatch(BaseModel):
    enabled: bool | None = None
    threshold: float | None = None
    name: str | None = None


@router.patch("/automation/{rule_id}")
def patch_rule(rule_id: str, payload: RulePatch, db: Session = Depends(get_db)) -> dict[str, Any]:
    r = db.query(AutomationRule).filter(AutomationRule.id == rule_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Rule not found")
    for k, v in payload.model_dump(exclude_none=True).items():
        setattr(r, k, v)
    db.commit()
    return {"id": r.id, "enabled": r.enabled, "threshold": r.threshold, "name": r.name}


@router.delete("/automation/{rule_id}")
def delete_rule(rule_id: str, db: Session = Depends(get_db)) -> dict[str, str]:
    r = db.query(AutomationRule).filter(AutomationRule.id == rule_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Rule not found")
    db.delete(r)
    db.commit()
    return {"deleted": rule_id}


@router.post("/automation/{rule_id}/test")
def test_rule(rule_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    r = db.query(AutomationRule).filter(AutomationRule.id == rule_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Rule not found")
    state = db.query(AppState).filter(AppState.id == 1).first()
    site = db.query(Site).filter(Site.id == r.site_id).first()
    snap = compute_site_snapshot(db, site, state)
    metric_val = {
        "tariff_rate": snap["active_tariff_rate"],
        "solar_surplus_kw": max(0.0, snap["solar_kw"] - snap["building_load_kw"]),
        "building_load_kw": snap["building_load_kw"],
        "battery_soc_pct": snap["battery_soc_pct"],
    }.get(r.trigger_metric, snap["building_load_kw"])

    ops = {
        ">": metric_val > r.threshold,
        ">=": metric_val >= r.threshold,
        "<": metric_val < r.threshold,
        "<=": metric_val <= r.threshold,
        "==": abs(metric_val - r.threshold) < 1e-6,
    }
    matched = ops.get(r.operator, False)
    r.trigger_count += 1
    r.last_triggered_utc = datetime.now(timezone.utc)
    db.add(ActivityLog(site_id=r.site_id, actor_role="admin", actor_name="Rule Evaluator", action="RULE_TESTED", target=r.name, details_json={"metric_val": metric_val, "matched": matched}))
    db.commit()
    return {"rule_id": r.id, "metric_value": metric_val, "threshold": r.threshold, "condition_matched": matched}


@router.get("/sites/{site_id}/anomalies")
def list_anomalies(site_id: str, db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    rows = db.query(AnomalyAlert).filter(AnomalyAlert.site_id == site_id).order_by(AnomalyAlert.timestamp_utc.desc()).all()
    return [
        {
            "id": a.id,
            "site_id": a.site_id,
            "device_id": a.device_id,
            "timestamp_utc": a.timestamp_utc.isoformat(),
            "severity": a.severity,
            "title": a.title,
            "rule_name": a.rule_name,
            "evidence_json": a.evidence_json,
            "status": a.status,
            "resolved_note": a.resolved_note,
        }
        for a in rows
    ]


@router.post("/anomalies/{alert_id}/acknowledge")
def acknowledge_anomaly(alert_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    a = db.query(AnomalyAlert).filter(AnomalyAlert.id == alert_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Anomaly alert not found")
    a.status = "acknowledged"
    db.add(ActivityLog(site_id=a.site_id, actor_role="admin", actor_name="Operator", action="ANOMALY_ACKNOWLEDGED", target=a.title, details_json={"alert_id": a.id}))
    db.commit()
    return {"id": a.id, "status": a.status}


class ResolveBody(BaseModel):
    note: str = "Verified and resolved in demo"


@router.post("/anomalies/{alert_id}/resolve")
def resolve_anomaly(alert_id: str, body: ResolveBody, db: Session = Depends(get_db)) -> dict[str, Any]:
    a = db.query(AnomalyAlert).filter(AnomalyAlert.id == alert_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Anomaly alert not found")
    a.status = "resolved"
    a.resolved_note = body.note
    db.add(ActivityLog(site_id=a.site_id, actor_role="admin", actor_name="Operator", action="ANOMALY_RESOLVED", target=a.title, details_json={"note": body.note}))
    db.commit()
    return {"id": a.id, "status": a.status, "resolved_note": a.resolved_note}


@router.post("/nexus-ai/query")
def query_nexus_ai(payload: NexusChatRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    site = db.query(Site).filter(Site.id == payload.site_id).first()
    state = db.query(AppState).filter(AppState.id == 1).first()
    if not site or not state:
        raise HTTPException(status_code=404, detail="Site not found")
    return answer_nexus_ai(db, site, state, payload.question, payload.language)


class AiProposalDecision(BaseModel):
    site_id: str
    title: str
    action_payload: dict[str, Any]


@router.post("/nexus-ai/approve")
def approve_ai_proposal(payload: AiProposalDecision, db: Session = Depends(get_db)) -> dict[str, Any]:
    act = payload.action_payload
    act_type = act.get("type")
    if act_type == "ev_schedule":
        ev_dev = db.query(Device).filter(Device.site_id == payload.site_id, Device.category == "ev").first()
        if ev_dev:
            ev_dev.mode = "Scheduled"
            ev_dev.schedule_json = {"start": act.get("start_time_local"), "end": act.get("end_time_local")}
            ev_dev.telemetry_note = f"AI Scheduled {act.get('start_time_local')}–{act.get('end_time_local')}"
        db.add(EvSchedule(
            id=f"{payload.site_id}-ai-ev-{int(datetime.now(timezone.utc).timestamp()) % 100000}",
            site_id=payload.site_id,
            device_id=ev_dev.id if ev_dev else None,
            target_kwh=float(act.get("target_kwh", 12.0)),
            charger_kw=float(act.get("charger_kw", 4.0)),
            start_time_local=str(act.get("start_time_local", "22:00")),
            end_time_local=str(act.get("end_time_local", "01:00")),
            deadline_local="06:00",
            immediate_cost=108.0,
            scheduled_cost=60.0,
            savings=48.0,
            currency="INR",
            status="approved",
        ))
    elif act_type == "enable_device" and act.get("device_id"):
        dev = db.query(Device).filter(Device.id == act["device_id"]).first()
        if dev:
            dev.is_on = True
            dev.status = "online"
            dev.current_kw = dev.rated_kw
            dev.mode = "Solar-Surplus"
            dev.telemetry_note = f"AI Approved · {dev.rated_kw:.2f} kW"

    db.add(ActivityLog(site_id=payload.site_id, actor_role="admin", actor_name="Nexus AI", action="AI_PROPOSAL_APPROVED", target=payload.title, details_json=act))
    db.commit()
    return {"status": "approved", "title": payload.title}


@router.post("/nexus-ai/dismiss")
def dismiss_ai_proposal(payload: AiProposalDecision) -> dict[str, Any]:
    # Dismissing must mutate zero simulation or device state
    return {"status": "dismissed", "title": payload.title, "state_changed": False}


@router.get("/sites/{site_id}/optimizations")
def list_optimizations(site_id: str, db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    state = db.query(AppState).filter(AppState.id == 1).first()
    site = db.query(Site).filter(Site.id == site_id).first()
    eff_cur = get_effective_currency(site, state) if site and state else "USD"
    sym = CURRENCY_SYMBOLS.get(eff_cur, "$")
    rows = db.query(OptimizationProposal).filter(OptimizationProposal.site_id == site_id).all()
    return [
        {
            "id": o.id,
            "site_id": o.site_id,
            "title": o.title,
            "category": o.category,
            "description": o.description,
            "schedule_summary": o.schedule_summary,
            "cost_assumptions": o.cost_assumptions,
            "affected_devices_json": o.affected_devices_json,
            "estimated_daily_savings": convert_currency(o.estimated_daily_savings, o.currency, eff_cur),
            "currency": eff_cur,
            "currency_symbol": sym,
            "status": o.status,
        }
        for o in rows
    ]


@router.post("/optimizations/{opt_id}/approve")
def approve_optimization(opt_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    o = db.query(OptimizationProposal).filter(OptimizationProposal.id == opt_id).first()
    if not o:
        raise HTTPException(status_code=404, detail="Proposal not found")
    o.status = "approved"
    for dev_id in o.affected_devices_json or []:
        dev = db.query(Device).filter(Device.id == dev_id).first()
        if dev:
            dev.mode = "AI-Optimized"
            if o.category == "solar_pump":
                dev.is_on = True
                dev.status = "online"
                dev.current_kw = dev.rated_kw
    db.add(ActivityLog(site_id=o.site_id, actor_role="admin", actor_name="Operator", action="OPTIMIZATION_APPROVED", target=o.title, details_json={"opt_id": o.id}))
    db.commit()
    return {"id": o.id, "status": o.status}


@router.post("/optimizations/{opt_id}/dismiss")
def dismiss_optimization(opt_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    o = db.query(OptimizationProposal).filter(OptimizationProposal.id == opt_id).first()
    if not o:
        raise HTTPException(status_code=404, detail="Proposal not found")
    o.status = "dismissed"
    db.commit()
    return {"id": o.id, "status": o.status}


@router.post("/optimizations/{opt_id}/undo")
def undo_optimization(opt_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    o = db.query(OptimizationProposal).filter(OptimizationProposal.id == opt_id).first()
    if not o:
        raise HTTPException(status_code=404, detail="Proposal not found")
    o.status = "pending"
    for dev_id in o.affected_devices_json or []:
        dev = db.query(Device).filter(Device.id == dev_id).first()
        if dev and o.category == "solar_pump":
            dev.is_on = False
            dev.status = "standby"
            dev.current_kw = 0.0
    db.add(ActivityLog(site_id=o.site_id, actor_role="admin", actor_name="Operator", action="OPTIMIZATION_UNDONE", target=o.title, details_json={"opt_id": o.id}))
    db.commit()
    return {"id": o.id, "status": o.status}
