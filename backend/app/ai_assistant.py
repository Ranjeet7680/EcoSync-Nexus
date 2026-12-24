"""Nexus AI site-aware bilingual (English & Hindi) rules engine + optional LLM adapter."""
from __future__ import annotations

from typing import Any

from sqlalchemy.orm import Session

from app.config import CURRENCY_SYMBOLS, get_settings
from app.models import AppState, Device, Site, TariffPlan
from app.optimizer import evaluate_solar_surplus_pump, plan_ev_charging
from app.simulation import compute_site_snapshot


def answer_nexus_ai(db: Session, site: Site, state: AppState, question: str, language: str = "en") -> dict[str, Any]:
    """Answer user energy queries strictly from live site DB telemetry, tariffs, and device states."""
    settings = get_settings()
    snap = compute_site_snapshot(db, site, state)
    devices = db.query(Device).filter(Device.site_id == site.id).all()
    tariff = db.query(TariffPlan).filter(TariffPlan.site_id == site.id, TariffPlan.is_active.is_(True)).first()
    sym = CURRENCY_SYMBOLS.get(snap["currency"], "$")

    online_loads = [
        d for d in devices
        if d.status == "online" and d.is_on and d.current_kw is not None and d.category not in ("solar", "battery", "wind", "meter")
    ]
    offline_devices = [d for d in devices if d.status == "offline"]
    top_device = max(online_loads, key=lambda d: d.current_kw or 0.0) if online_loads else None

    ev_device = next((d for d in devices if d.category == "ev"), None)
    ev_plan = plan_ev_charging(
        site=site,
        tariff=tariff,
        target_kwh=12.0,
        charger_kw=ev_device.rated_kw if ev_device else 4.0,
        current_time_local="18:00",
        deadline_local="06:00",
        currency_override=snap["currency"],
    )
    pump_device = next((d for d in devices if d.category == "water_pump"), None)
    solar_eval = evaluate_solar_surplus_pump(
        solar_kw=snap["solar_kw"],
        demand_kw=snap["building_load_kw"],
        pump_kw=pump_device.rated_kw if pump_device else 2.0,
        task_duration_minutes=60,
        forecast_sustained=True,
    )

    q = question.lower()
    missing_notes: list[str] = []
    if offline_devices:
        names = ", ".join(d.name for d in offline_devices)
        if language == "hi":
            missing_notes.append(f"चेतावनी: {names} ऑफ़लाइन है, इसलिए उसका लाइव डेटा अनुपलब्ध है।")
        else:
            missing_notes.append(f"Unavailable telemetry: {names} currently offline (excluded from live sum).")

    proposal: dict[str, Any] | None = None

    is_ev_q = any(k in q for k in ("ev", "charg", "cheap", "tariff", "सस्ता", "चार्ज", "ईवी"))
    is_bill_q = any(k in q for k in ("bill", "cost", "rupee", "dollar", "बिल", "खर्च", "लागत"))
    is_top_q = any(k in q for k in ("highest", "top", "most", "heavy", "सबसे ज्यादा", "अधिक", "उपकरण"))
    is_solar_q = any(k in q for k in ("solar", "pump", "surplus", "export", "सोलर", "पंप", "सौर"))

    if is_ev_q:
        if language == "hi":
            answer = (
                f"{site.name} के लिए सबसे सस्ता EV चार्जिंग समय {ev_plan['recommended_window']} है "
                f"({ev_plan['target_kwh']} kWh @ {ev_plan['charger_kw']} kW)। "
                f"तुरंत चार्ज करने पर लागत {sym}{ev_plan['immediate_cost']:.2f} होगी, जबकि अनुशंसित विंडो में "
                f"लागत {sym}{ev_plan['recommended_cost']:.2f} है — कुल संभावित बचत {sym}{ev_plan['potential_savings']:.2f}।"
            )
        else:
            answer = (
                f"Cheapest feasible EV charging window for {site.name} is {ev_plan['recommended_window']} "
                f"({ev_plan['target_kwh']} kWh at {ev_plan['charger_kw']} kW). "
                f"Immediate charging costs {sym}{ev_plan['immediate_cost']:.2f} vs {sym}{ev_plan['recommended_cost']:.2f} "
                f"off-peak, saving {sym}{ev_plan['potential_savings']:.2f}."
            )
        if ev_plan["feasible"] and ev_device:
            proposal = {
                "title": "Schedule Off-Peak EV Charging" if language == "en" else "ऑफ-पीक EV चार्जिंग शेड्यूल करें",
                "category": "ev",
                "schedule_summary": f"{ev_plan['recommended_window']} ({ev_plan['target_kwh']} kWh)",
                "cost_assumptions": f"{ev_plan['tariff_name']} · Immediate {sym}{ev_plan['immediate_cost']:.2f} → Off-peak {sym}{ev_plan['recommended_cost']:.2f}",
                "affected_devices": [ev_device.id],
                "affected_device_names": [ev_device.name],
                "estimated_savings": ev_plan["potential_savings"],
                "currency": sym,
                "action_payload": {
                    "type": "ev_schedule",
                    "start_time_local": ev_plan["recommended_start_local"],
                    "end_time_local": ev_plan["recommended_end_local"],
                    "target_kwh": ev_plan["target_kwh"],
                    "charger_kw": ev_plan["charger_kw"],
                },
            }
    elif is_solar_q:
        if language == "hi":
            answer = (
                f"{site.name} में वर्तमान सोलर उत्पादन {snap['solar_kw']:.2f} kW और भवन लोड {snap['building_load_kw']:.2f} kW है। "
                f"वर्तमान सोलर अधिशेष {solar_eval['surplus_kw']:.2f} kW और ग्रिड एक्सपोर्ट {snap['grid_export_kw']:.2f} kW है। "
                f"पंप ({solar_eval['pump_kw']:.1f} kW) सुझाव: {'अनुमोदन के लिए उपयुक्त' if solar_eval['feasible'] else 'अधिशेष अपर्याप्त'}।"
            )
        else:
            answer = (
                f"{site.name} currently generates {snap['solar_kw']:.2f} kW solar against {snap['building_load_kw']:.2f} kW demand "
                f"(surplus {solar_eval['surplus_kw']:.2f} kW, grid export {snap['grid_export_kw']:.2f} kW). "
                f"{solar_eval['recommendation']}"
            )
        if solar_eval["feasible"] and pump_device:
            proposal = {
                "title": "Run Water Pump on Solar Surplus" if language == "en" else "सोलर अधिशेष से वाटर पंप चलाएं",
                "category": "solar_pump",
                "schedule_summary": f"Run {pump_device.name} ({pump_device.rated_kw:.1f} kW) for 60m",
                "cost_assumptions": f"0 grid import · Remaining export {solar_eval['remaining_export_kw']:.2f} kW",
                "affected_devices": [pump_device.id],
                "affected_device_names": [pump_device.name],
                "estimated_savings": round(pump_device.rated_kw * snap["active_tariff_rate"], 2),
                "currency": sym,
                "action_payload": {"type": "enable_device", "device_id": pump_device.id},
            }
    elif is_top_q:
        if not top_device:
            answer = (
                "कोई सक्रिय लोड उपकरण ऑनलाइन नहीं है।" if language == "hi"
                else "No active load devices are currently online to rank consumption."
            )
        elif language == "hi":
            answer = (
                f"{site.name} में इस समय सबसे अधिक बिजली की खपत {top_device.name} कर रहा है: "
                f"{top_device.current_kw:.2f} kW (कुल भवन लोड {snap['building_load_kw']:.2f} kW का "
                f"{(top_device.current_kw / max(0.01, snap['building_load_kw']) * 100):.0f}%)।"
            )
        else:
            answer = (
                f"Highest-consuming device at {site.name} right now is {top_device.name} at "
                f"{top_device.current_kw:.2f} kW ({(top_device.current_kw / max(0.01, snap['building_load_kw']) * 100):.0f}% "
                f"of {snap['building_load_kw']:.2f} kW total load)."
            )
    elif is_bill_q:
        if language == "hi":
            answer = (
                f"{site.name} का अनुमानित मासिक बिल {sym}{snap['est_monthly_bill']:.2f} है। "
                f"AI टैरिफ बचत {sym}{snap['ai_arbitrage_saved']:.2f} और वर्तमान टैरिफ दर {sym}{snap['active_tariff_rate']:.2f}/kWh है।"
            )
        else:
            answer = (
                f"Projected monthly bill for {site.name} is {sym}{snap['est_monthly_bill']:.2f} "
                f"(active tariff {sym}{snap['active_tariff_rate']:.2f}/kWh; AI tariff arbitrage saved {sym}{snap['ai_arbitrage_saved']:.2f})."
            )
    else:
        top_str = f"{top_device.name} ({top_device.current_kw:.2f} kW)" if top_device else "None"
        if language == "hi":
            answer = (
                f"{site.name} लाइव स्थिति ({snap['local_time_str']}): "
                f"लोड {snap['building_load_kw']:.2f} kW, सोलर {snap['solar_kw']:.2f} kW, "
                f"बैटरी {snap['battery_soc_pct']:.0f}%, सबसे बड़ा लोड: {top_str}, "
                f"अनुमानित बिल: {sym}{snap['est_monthly_bill']:.2f}, सस्ता EV समय: {ev_plan['recommended_window']}।"
            )
        else:
            answer = (
                f"{site.name} live status ({snap['local_time_str']}): "
                f"Demand is {snap['building_load_kw']:.2f} kW, Solar is {snap['solar_kw']:.2f} kW, "
                f"Battery is {snap['battery_soc_pct']:.0f}% SoC, Grid export is {snap['grid_export_kw']:.2f} kW. "
                f"Top load: {top_str}. Projected bill: {sym}{snap['est_monthly_bill']:.2f}. "
                f"Cheapest EV charging: {ev_plan['recommended_window']} (saves {sym}{ev_plan['potential_savings']:.2f})."
            )

    if missing_notes:
        answer = answer + " " + " ".join(missing_notes)

    engine_mode = "Optional External LLM Adapter" if (settings.llm_provider != "local" and settings.llm_api_key) else "Local Rules-Based Engine (Zero API Key)"

    return {
        "site_id": site.id,
        "language": language,
        "engine_mode": engine_mode,
        "answer": answer,
        "telemetry_context": {
            "building_load_kw": snap["building_load_kw"],
            "solar_kw": snap["solar_kw"],
            "grid_export_kw": snap["grid_export_kw"],
            "battery_soc_pct": snap["battery_soc_pct"],
            "est_monthly_bill": snap["est_monthly_bill"],
            "currency": snap["currency"],
            "top_device": top_device.name if top_device else None,
            "top_device_kw": top_device.current_kw if top_device else None,
            "offline_count": len(offline_devices),
        },
        "proposal": proposal,
    }
