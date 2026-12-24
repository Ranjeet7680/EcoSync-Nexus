"""SQLAlchemy ORM models for EcoSync Nexus (all timestamps stored in UTC)."""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Site(Base):
    __tablename__ = "sites"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    subtitle: Mapped[str] = mapped_column(String(256), nullable=False)
    site_type: Mapped[str] = mapped_column(String(32), nullable=False)  # home | commercial | microgrid
    timezone: Mapped[str] = mapped_column(String(64), nullable=False, default="Asia/Kolkata")
    currency: Mapped[str] = mapped_column(String(8), nullable=False, default="INR")
    solar_capacity_kw: Mapped[float] = mapped_column(Float, nullable=False, default=10.0)
    battery_capacity_kwh: Mapped[float] = mapped_column(Float, nullable=False, default=27.4)
    battery_soc_pct: Mapped[float] = mapped_column(Float, nullable=False, default=78.0)
    battery_reserve_pct: Mapped[float] = mapped_column(Float, nullable=False, default=20.0)
    battery_max_rate_kw: Mapped[float] = mapped_column(Float, nullable=False, default=5.0)
    feeder_limit_kw: Mapped[float] = mapped_column(Float, nullable=False, default=15.0)
    grid_emission_factor_kg_per_kwh: Mapped[float] = mapped_column(Float, nullable=False, default=0.71)
    location_label: Mapped[str] = mapped_column(String(128), nullable=False, default="Bengaluru, IN")
    area_sqm: Mapped[float] = mapped_column(Float, nullable=False, default=240.0)
    created_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    rooms: Mapped[list[Room]] = relationship(back_populates="site", cascade="all, delete-orphan")
    devices: Mapped[list[Device]] = relationship(back_populates="site", cascade="all, delete-orphan")


class Room(Base):
    __tablename__ = "rooms"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    site_id: Mapped[str] = mapped_column(ForeignKey("sites.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    zone_type: Mapped[str] = mapped_column(String(64), nullable=False, default="residential")
    target_temp_c: Mapped[float] = mapped_column(Float, nullable=False, default=22.0)

    site: Mapped[Site] = relationship(back_populates="rooms")
    devices: Mapped[list[Device]] = relationship(back_populates="room")


class Device(Base):
    __tablename__ = "devices"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    site_id: Mapped[str] = mapped_column(ForeignKey("sites.id", ondelete="CASCADE"), index=True)
    room_id: Mapped[str | None] = mapped_column(ForeignKey("rooms.id", ondelete="SET NULL"), nullable=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    category: Mapped[str] = mapped_column(String(48), nullable=False)
    rated_kw: Mapped[float] = mapped_column(Float, nullable=False, default=1.0)
    current_kw: Mapped[float | None] = mapped_column(Float, nullable=True, default=0.0)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="online")  # online | offline | standby
    is_on: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    mode: Mapped[str] = mapped_column(String(32), nullable=False, default="Eco-Smart")
    priority: Mapped[int] = mapped_column(Integer, nullable=False, default=3)  # 1=critical .. 5=deferrable
    manual_override: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    schedule_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    telemetry_note: Mapped[str] = mapped_column(String(128), nullable=False, default="Normal")
    last_seen_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    site: Mapped[Site] = relationship(back_populates="devices")
    room: Mapped[Room | None] = relationship(back_populates="devices")


class TelemetryInterval(Base):
    __tablename__ = "telemetry_intervals"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    site_id: Mapped[str] = mapped_column(ForeignKey("sites.id", ondelete="CASCADE"), index=True)
    timestamp_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    solar_kw: Mapped[float] = mapped_column(Float, nullable=False)
    building_load_kw: Mapped[float] = mapped_column(Float, nullable=False)
    battery_charge_kw: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    battery_discharge_kw: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    grid_import_kw: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    grid_export_kw: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    battery_soc_pct: Mapped[float] = mapped_column(Float, nullable=False, default=78.0)
    irradiance_wm2: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    temp_c: Mapped[float] = mapped_column(Float, nullable=False, default=24.0)
    tariff_rate_per_kwh: Mapped[float] = mapped_column(Float, nullable=False, default=0.14)
    is_stale: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)


class TariffPlan(Base):
    __tablename__ = "tariff_plans"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    site_id: Mapped[str] = mapped_column(ForeignKey("sites.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    plan_type: Mapped[str] = mapped_column(String(24), nullable=False, default="tou")  # tou | flat | slab
    currency: Mapped[str] = mapped_column(String(8), nullable=False, default="INR")
    flat_rate: Mapped[float] = mapped_column(Float, nullable=False, default=7.0)
    feed_in_rate: Mapped[float] = mapped_column(Float, nullable=False, default=3.5)
    fixed_monthly_charge: Mapped[float] = mapped_column(Float, nullable=False, default=150.0)
    tou_windows_json: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    slabs_json: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class AutomationRule(Base):
    __tablename__ = "automation_rules"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    site_id: Mapped[str] = mapped_column(ForeignKey("sites.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    trigger_metric: Mapped[str] = mapped_column(String(64), nullable=False)
    operator: Mapped[str] = mapped_column(String(16), nullable=False)
    threshold: Mapped[float] = mapped_column(Float, nullable=False)
    action_device_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    action_type: Mapped[str] = mapped_column(String(32), nullable=False)  # turn_on | turn_off | set_eco | shed
    schedule_window: Mapped[str] = mapped_column(String(64), nullable=False, default="Always")
    enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    last_triggered_utc: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    trigger_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class AnomalyAlert(Base):
    __tablename__ = "anomaly_alerts"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    site_id: Mapped[str] = mapped_column(ForeignKey("sites.id", ondelete="CASCADE"), index=True)
    device_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    timestamp_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    severity: Mapped[str] = mapped_column(String(24), nullable=False, default="warning")
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    rule_name: Mapped[str] = mapped_column(String(64), nullable=False)
    evidence_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="open")  # open | acknowledged | resolved
    resolved_note: Mapped[str] = mapped_column(Text, nullable=False, default="")


class EvSchedule(Base):
    __tablename__ = "ev_schedules"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    site_id: Mapped[str] = mapped_column(ForeignKey("sites.id", ondelete="CASCADE"), index=True)
    device_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    target_kwh: Mapped[float] = mapped_column(Float, nullable=False)
    charger_kw: Mapped[float] = mapped_column(Float, nullable=False)
    start_time_local: Mapped[str] = mapped_column(String(16), nullable=False)
    end_time_local: Mapped[str] = mapped_column(String(16), nullable=False)
    deadline_local: Mapped[str] = mapped_column(String(16), nullable=False)
    immediate_cost: Mapped[float] = mapped_column(Float, nullable=False)
    scheduled_cost: Mapped[float] = mapped_column(Float, nullable=False)
    savings: Mapped[float] = mapped_column(Float, nullable=False)
    currency: Mapped[str] = mapped_column(String(8), nullable=False, default="INR")
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="approved")
    created_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class OptimizationProposal(Base):
    __tablename__ = "optimization_proposals"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    site_id: Mapped[str] = mapped_column(ForeignKey("sites.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    schedule_summary: Mapped[str] = mapped_column(String(256), nullable=False)
    cost_assumptions: Mapped[str] = mapped_column(String(256), nullable=False)
    affected_devices_json: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    estimated_daily_savings: Mapped[float] = mapped_column(Float, nullable=False)
    currency: Mapped[str] = mapped_column(String(8), nullable=False, default="USD")
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="pending")
    created_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class EnergyTradeOffer(Base):
    __tablename__ = "energy_trade_offers"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    site_id: Mapped[str] = mapped_column(ForeignKey("sites.id", ondelete="CASCADE"), index=True)
    peer_name: Mapped[str] = mapped_column(String(128), nullable=False)
    side: Mapped[str] = mapped_column(String(16), nullable=False)  # sell | buy
    energy_kwh: Mapped[float] = mapped_column(Float, nullable=False)
    price_per_kwh: Mapped[float] = mapped_column(Float, nullable=False)
    currency: Mapped[str] = mapped_column(String(8), nullable=False, default="INR")
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="open")  # open | matched | cancelled
    created_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    matched_utc: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class EnergyGoal(Base):
    __tablename__ = "energy_goals"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    site_id: Mapped[str] = mapped_column(ForeignKey("sites.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    goal_type: Mapped[str] = mapped_column(String(32), nullable=False)
    target_value: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[str] = mapped_column(String(24), nullable=False)
    period: Mapped[str] = mapped_column(String(24), nullable=False, default="monthly")
    created_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class BillRecord(Base):
    __tablename__ = "bill_records"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    site_id: Mapped[str] = mapped_column(ForeignKey("sites.id", ondelete="CASCADE"), index=True)
    period_label: Mapped[str] = mapped_column(String(64), nullable=False)
    total_kwh: Mapped[float] = mapped_column(Float, nullable=False)
    solar_offset_kwh: Mapped[float] = mapped_column(Float, nullable=False)
    energy_charge: Mapped[float] = mapped_column(Float, nullable=False)
    fixed_charge: Mapped[float] = mapped_column(Float, nullable=False)
    feed_in_credit: Mapped[float] = mapped_column(Float, nullable=False)
    net_amount: Mapped[float] = mapped_column(Float, nullable=False)
    currency: Mapped[str] = mapped_column(String(8), nullable=False, default="USD")
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="paid")
    issued_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class AppState(Base):
    __tablename__ = "app_state"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    active_site_id: Mapped[str] = mapped_column(String(64), nullable=False, default="microgrid")
    mode: Mapped[str] = mapped_column(String(24), nullable=False, default="live")  # live | reference
    demo_clock_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    theme: Mapped[str] = mapped_column(String(16), nullable=False, default="dark")
    language: Mapped[str] = mapped_column(String(8), nullable=False, default="en")
    display_currency: Mapped[str] = mapped_column(String(8), nullable=False, default="SITE")  # SITE | USD | INR | EUR
    units: Mapped[str] = mapped_column(String(16), nullable=False, default="metric")
    active_role: Mapped[str] = mapped_column(String(24), nullable=False, default="admin")  # admin | viewer
    profile_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    subscription_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    site_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    actor_role: Mapped[str] = mapped_column(String(24), nullable=False, default="admin")
    actor_name: Mapped[str] = mapped_column(String(64), nullable=False, default="Ranjeet Kumar")
    action: Mapped[str] = mapped_column(String(64), nullable=False)
    target: Mapped[str] = mapped_column(String(128), nullable=False)
    details_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    timestamp_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class NotificationItem(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    site_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    severity: Mapped[str] = mapped_column(String(24), nullable=False, default="info")
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    link_route: Mapped[str] = mapped_column(String(128), nullable=False, default="/overview")
    is_read: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    timestamp_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class UserAccount(Base):
    __tablename__ = "user_accounts"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    full_name: Mapped[str] = mapped_column(String(128), nullable=False)
    email: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(256), nullable=False)
    role: Mapped[str] = mapped_column(String(24), nullable=False, default="operator")
    is_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    firebase_uid: Mapped[str | None] = mapped_column(String(128), nullable=True)
    created_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class AuthOtpToken(Base):
    __tablename__ = "auth_otp_tokens"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    email: Mapped[str] = mapped_column(String(160), index=True, nullable=False)
    purpose: Mapped[str] = mapped_column(String(32), nullable=False)  # verify_email | reset_password
    code_hash: Mapped[str] = mapped_column(String(128), nullable=False)
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    used: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    expires_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class UserSession(Base):
    __tablename__ = "user_sessions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("user_accounts.id", ondelete="CASCADE"), index=True)
    user_agent: Mapped[str] = mapped_column(String(256), nullable=False, default="Browser")
    revoked: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    expires_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
