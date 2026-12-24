"""Idempotent seed initializer from read-only EcoSync_Nexus_Demo.sqlite into writable user-state DB.
Does NOT copy readings_15min or device_loads_15min (those are queried directly from data/demo/EcoSync_Nexus_Demo.sqlite).
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.demo_store import (
    fetch_demo_daily,
    fetch_demo_devices,
    fetch_demo_notifications,
    fetch_demo_readings_15min,
    fetch_demo_sites,
    fetch_demo_snapshots,
    fetch_demo_tariffs,
)
from app.auth_service import hash_password
from app.models import (
    ActivityLog,
    AnomalyAlert,
    AppState,
    AuthOtpToken,
    AutomationRule,
    BillRecord,
    Device,
    EnergyGoal,
    EnergyTradeOffer,
    EvSchedule,
    NotificationItem,
    OptimizationProposal,
    Room,
    Site,
    TariffPlan,
    UserAccount,
    UserSession,
)

# Reference anchor: 2026-12-24 12:00:00 IST == 2026-12-24 06:30:00 UTC
SEED_ANCHOR_UTC = datetime(2026, 12, 24, 6, 30, 0, tzinfo=timezone.utc)


def _infer_category(device_id: str, role: str) -> str:
    if role == "solar":
        return "solar"
    if role == "battery":
        return "battery"
    lid = device_id.lower()
    if "-ev" in lid:
        return "ev"
    if "-hvac" in lid or "cooling" in lid or "fans" in lid:
        return "hvac"
    if "-pump" in lid or "treatment" in lid:
        return "water_pump"
    if "-heater" in lid:
        return "water_heater"
    if "-lights" in lid:
        return "lighting"
    return "appliance"


def _infer_rated_kw(site_id: str, dev_id: str, snapshot_kw: float, role: str) -> float:
    if role == "solar":
        return 8.0 if site_id == "home" else (45.0 if site_id == "office" else 150.0)
    if role == "battery":
        return 4.0 if site_id == "home" else (20.0 if site_id == "office" else 55.0)
    if "-ev" in dev_id:
        return 4.0
    if "-pump" in dev_id:
        return 2.0
    if "-heater" in dev_id:
        return 2.5
    return max(0.5, round(max(snapshot_kw, 0.5) * 1.25, 2))


def seed_database(db: Session, force_reset: bool = False) -> None:
    """Populate writable user overlay DB from data/demo/EcoSync_Nexus_Demo.sqlite safely."""
    if force_reset:
        for model in (
            UserSession,
            AuthOtpToken,
            UserAccount,
            NotificationItem,
            ActivityLog,
            BillRecord,
            EnergyGoal,
            EnergyTradeOffer,
            OptimizationProposal,
            EvSchedule,
            AnomalyAlert,
            AutomationRule,
            TariffPlan,
            Device,
            Room,
            Site,
            AppState,
        ):
            db.query(model).delete()
        db.commit()

    if db.query(UserAccount).count() == 0:
        db.add(
            UserAccount(
                id="usr-ranjeet",
                full_name="Ranjeet Kumar",
                email="ranjeet.kumar@nexora.energy",
                password_hash=hash_password("EcoSync#2026"),
                role="admin",
                is_verified=True,
                created_utc=SEED_ANCHOR_UTC,
            )
        )
        db.commit()

    if db.query(Site).count() > 0:
        return

    demo_sites = fetch_demo_sites()
    demo_snaps = fetch_demo_snapshots()
    demo_tariffs = fetch_demo_tariffs()
    demo_notifs = fetch_demo_notifications()

    db.add(
        AppState(
            id=1,
            active_site_id="microgrid",
            mode="live",
            demo_clock_utc=SEED_ANCHOR_UTC,
            theme="dark",
            language="en",
            display_currency="SITE",
            units="metric",
            active_role="admin",
            profile_json={
                "name": "Ranjeet Kumar",
                "role_title": "Team Leader · Energy Systems Architect",
                "email": "ranjeet@nexora-ecosync.demo",
                "organization": "Nexora Team",
                "alerts_email": True,
                "alerts_push": True,
            },
            subscription_json={
                "tier": "Nexus Pro Microgrid (Demo)",
                "billing_cycle": "monthly",
                "price_display": "₹0 Demo Sandbox",
                "max_sites": 10,
                "max_nodes": 500,
            },
        )
    )

    # Convert demo tariffs table into TOU windows
    tou_windows = []
    for t in demo_tariffs:
        sh = int(t["start_minute"] // 60)
        eh = int(t["end_minute"] // 60)
        tou_windows.append({
            "label": t["period"].title(),
            "start_hour": sh,
            "end_hour": eh,
            "rate": float(t["import_inr_per_kwh"]),
        })

    for s in demo_sites:
        sid = s["site_id"]
        snap = demo_snaps.get(sid, {})
        site_type = "commercial" if sid == "office" else sid
        loc = "Bengaluru, IN (Suryanagar)" if sid == "microgrid" else ("Bengaluru, IN (Orchid)" if sid == "office" else "Bengaluru, IN (Neem House)")
        area = 18500.0 if sid == "microgrid" else (4200.0 if sid == "office" else 240.0)

        site = Site(
            id=sid,
            name=s["site_name"],
            subtitle=f"{s['environment']} · {snap.get('connected_count', 16)} IoT Nodes Online",
            site_type=site_type,
            timezone=s["timezone"],
            currency=s["currency"],
            solar_capacity_kw=float(s["pv_capacity_kw"]),
            battery_capacity_kwh=float(s["battery_capacity_kwh"]),
            battery_soc_pct=float(snap.get("battery_soc_pct", 72)),
            battery_reserve_pct=float(s["battery_reserve_pct"]),
            battery_max_rate_kw=float(s["battery_limit_kw"]),
            feeder_limit_kw=float(s["pv_capacity_kw"]) * 1.4,
            grid_emission_factor_kg_per_kwh=0.71,
            location_label=loc,
            area_sqm=area,
        )
        db.add(site)
        db.flush()

        db.add(
            TariffPlan(
                id=f"tariff-{sid}",
                site_id=sid,
                name="INR-DEMO Time-of-Use Tariff",
                plan_type="tou",
                currency="INR",
                flat_rate=7.0,
                feed_in_rate=0.0,
                fixed_monthly_charge=0.0,
                tou_windows_json=tou_windows,
                slabs_json=[
                    {"up_to_kwh": 200, "rate": 5.0},
                    {"up_to_kwh": 500, "rate": 7.0},
                    {"up_to_kwh": None, "rate": 9.0},
                ],
                is_active=True,
            )
        )

        # Create rooms from distinct device zones
        site_devs = fetch_demo_devices(sid)
        zone_map: dict[str, str] = {}
        for z_idx, zone_name in enumerate(sorted({d["zone"] for d in site_devs})):
            rid = f"{sid}-room-{z_idx + 1}"
            zone_map[zone_name] = rid
            db.add(
                Room(
                    id=rid,
                    site_id=sid,
                    name=zone_name,
                    zone_type="outdoor" if "rooftop" in zone_name.lower() or "road" in zone_name.lower() else "conditioned",
                    target_temp_c=23.0,
                )
            )
        db.flush()

        for d in site_devs:
            did = d["device_id"]
            role = d["role"]
            cat = _infer_category(did, role)
            snap_kw = float(d["snapshot_kw"])
            is_online = bool(d["online"])
            is_on = snap_kw > 0.0 or role in ("solar", "battery")
            rated = _infer_rated_kw(sid, did, snap_kw, role)
            prio = 1 if (not d["controllable"] or role in ("solar", "battery")) else (4 if "-ev" in did or "-pump" in did else 3)
            db.add(
                Device(
                    id=did,
                    site_id=sid,
                    room_id=zone_map.get(d["zone"]),
                    name=d["device_name"],
                    category=cat,
                    rated_kw=rated,
                    current_kw=snap_kw if is_online else None,
                    status="online" if (is_online and is_on) else ("offline" if not is_online else "standby"),
                    is_on=is_on,
                    mode="Eco-Smart" if d["controllable"] else "Monitored",
                    priority=prio,
                    manual_override=False,
                    schedule_json={"controllable": bool(d["controllable"]), "role": role},
                    telemetry_note=f"{snap_kw:.2f} kW · {role.upper()}" if is_on else "0.00 kW · Standby",
                    last_seen_utc=SEED_ANCHOR_UTC,
                )
            )

        # Derive monthly historical bills from read-only `daily` table (Oct, Nov, Dec 1-23)
        daily_rows = fetch_demo_daily(sid, limit=95)
        for month_prefix, label in [("2026-10", "Oct 2026"), ("2026-11", "Nov 2026"), ("2026-12", "Dec 1–23, 2026")]:
            m_rows = [r for r in daily_rows if r["local_date"].startswith(month_prefix)]
            if not m_rows:
                continue
            load_kwh = round(sum(r["load_kwh"] for r in m_rows), 2)
            solar_kwh = round(sum(r["solar_kwh"] for r in m_rows), 2)
            imp_cost = round(sum(r["import_cost_inr"] for r in m_rows), 2)
            db.add(
                BillRecord(
                    id=f"{sid}-bill-{month_prefix}",
                    site_id=sid,
                    period_label=label,
                    total_kwh=load_kwh,
                    solar_offset_kwh=solar_kwh,
                    energy_charge=imp_cost,
                    fixed_charge=0.0,
                    feed_in_credit=0.0,
                    net_amount=imp_cost,
                    currency="INR",
                    status="projected" if month_prefix == "2026-12" else "paid",
                    issued_utc=SEED_ANCHOR_UTC,
                )
            )

        # Detect statistical anomalies from the real 90-day 15-min readings (top spikes)
        r15 = fetch_demo_readings_15min(sid, limit=96 * 14)
        if r15:
            loads = [r["load_kw"] for r in r15]
            mean_l = sum(loads) / len(loads)
            peak_row = max(r15, key=lambda r: r["load_kw"])
            db.add(
                AnomalyAlert(
                    id=f"{sid}-anom-peak",
                    site_id=sid,
                    device_id=f"{sid}-hvac" if sid != "microgrid" else "microgrid-north",
                    timestamp_utc=datetime.fromisoformat(peak_row["ts_utc"].replace("Z", "+00:00")),
                    severity="warning",
                    title=f"14-Day Peak Load Event ({peak_row['load_kw']:.2f} kW vs {mean_l:.2f} kW mean)",
                    rule_name="14d_peak_load_threshold",
                    evidence_json={
                        "observed_kw": round(peak_row["load_kw"], 2),
                        "14d_mean_kw": round(mean_l, 2),
                        "local_date": peak_row["local_date"],
                        "local_time": peak_row["local_time"],
                        "voltage_ln_v": peak_row["voltage_ln_v"],
                        "frequency_hz": peak_row["frequency_hz"],
                        "explanation": "Highest 15-minute load draw observed across the last 14 days of IST intervals.",
                    },
                    status="open",
                )
            )

        # Seed automation rules, proposals, P2P offers, goals, EV baseline
        ev_dev_id = f"{sid}-ev"
        pump_dev_id = f"{sid}-pump"
        db.add_all([
            AutomationRule(
                id=f"{sid}-rule-1",
                site_id=sid,
                name="Peak Tariff EV Deferral (18:00–22:00)",
                trigger_metric="tariff_rate",
                operator=">",
                threshold=8.0,
                action_device_id=ev_dev_id,
                action_type="set_eco",
                schedule_window="18:00–22:00 IST",
                enabled=True,
                trigger_count=12,
            ),
            AutomationRule(
                id=f"{sid}-rule-2",
                site_id=sid,
                name="Solar Surplus Water Pump Dispatch",
                trigger_metric="solar_surplus_kw",
                operator=">=",
                threshold=2.0,
                action_device_id=pump_dev_id,
                action_type="turn_on",
                schedule_window="11:00–15:00 IST",
                enabled=True,
                trigger_count=7,
            ),
        ])

        db.add_all([
            OptimizationProposal(
                id=f"{sid}-opt-1",
                site_id=sid,
                title="Shift EV Charging to 22:00–01:00 Off-Peak",
                category="ev",
                description="Defer 12 kWh @ 4 kW EV charging from ₹9/kWh peak to ₹5/kWh overnight window.",
                schedule_summary="22:00–01:00 IST (4 kW · 3.0h)",
                cost_assumptions="INR-DEMO TOU: ₹9/kWh peak vs ₹5/kWh overnight",
                affected_devices_json=[ev_dev_id],
                estimated_daily_savings=48.0,
                currency="INR",
                status="pending",
            ),
            OptimizationProposal(
                id=f"{sid}-opt-2",
                site_id=sid,
                title="Run 2 kW Water Pump on Midday Solar Surplus",
                category="solar_pump",
                description="Utilize sustained midday solar surplus to run the 2 kW pump with zero grid import.",
                schedule_summary="12:00–13:00 IST (2.0 kW sustained)",
                cost_assumptions="Avoids ₹7/kWh daytime import",
                affected_devices_json=[pump_dev_id],
                estimated_daily_savings=14.0,
                currency="INR",
                status="pending",
            ),
        ])

        db.add_all([
            EnergyTradeOffer(
                id=f"{sid}-trade-1",
                site_id=sid,
                peer_name="Suryanagar Solar Block C",
                side="sell",
                energy_kwh=25.0,
                price_per_kwh=5.40,
                currency="INR",
                status="open",
            ),
            EnergyTradeOffer(
                id=f"{sid}-trade-2",
                site_id=sid,
                peer_name="Orchid EV Bay Co-op",
                side="buy",
                energy_kwh=18.0,
                price_per_kwh=6.10,
                currency="INR",
                status="open",
            ),
        ])

        db.add_all([
            EnergyGoal(
                id=f"{sid}-goal-1",
                site_id=sid,
                name="30-Day Grid Independence Target",
                goal_type="grid_independence",
                target_value=85.0 if sid == "home" else 50.0,
                unit="%",
                period="monthly",
            ),
            EnergyGoal(
                id=f"{sid}-goal-2",
                site_id=sid,
                name="December Energy Cost Cap",
                goal_type="monthly_cost",
                target_value=1200.0 if sid == "home" else (70000.0 if sid == "office" else 260000.0),
                unit="INR",
                period="monthly",
            ),
        ])

        db.add(
            EvSchedule(
                id=f"{sid}-ev-sched-init",
                site_id=sid,
                device_id=ev_dev_id,
                target_kwh=12.0,
                charger_kw=4.0,
                start_time_local="22:00",
                end_time_local="01:00",
                deadline_local="06:00",
                immediate_cost=108.0,
                scheduled_cost=60.0,
                savings=48.0,
                currency="INR",
                status="proposed",
            )
        )

        db.add(
            ActivityLog(
                site_id=sid,
                actor_role="system",
                actor_name="EcoSync Demo Connector",
                action="DEMO_DB_LINKED",
                target=s["site_name"],
                details_json={"source": "data/demo/EcoSync_Nexus_Demo.sqlite", "devices": len(site_devs)},
                timestamp_utc=SEED_ANCHOR_UTC,
            )
        )

    for n in demo_notifs:
        db.add(
            NotificationItem(
                id=n["id"],
                site_id=n["site_id"],
                severity="warning" if n["category"] == "demand" else "info",
                title=f"{n['category'].title()} Alert · {n['source_id']}",
                message=n["message"],
                link_route=n["path"],
                is_read=(n["status"] != "unread"),
                timestamp_utc=datetime.fromisoformat(n["ts_utc"].replace("Z", "+00:00")),
            )
        )

    db.commit()
