"""Pydantic v2 request and response schemas for EcoSync Nexus API."""
from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class SiteOut(BaseModel):
    id: str
    name: str
    subtitle: str
    site_type: str
    timezone: str
    currency: str
    solar_capacity_kw: float
    battery_capacity_kwh: float
    battery_soc_pct: float
    battery_reserve_pct: float
    battery_max_rate_kw: float
    feeder_limit_kw: float
    grid_emission_factor_kg_per_kwh: float
    location_label: str
    area_sqm: float


class SiteCreate(BaseModel):
    name: str = Field(min_length=2, max_length=128)
    site_type: str = Field(pattern="^(home|commercial|microgrid)$")
    timezone: str = "Asia/Kolkata"
    currency: str = Field(default="INR", pattern="^(USD|INR|EUR)$")
    solar_capacity_kw: float = Field(gt=0, le=5000)
    battery_capacity_kwh: float = Field(gt=0, le=10000)
    feeder_limit_kw: float = Field(gt=0, le=5000)
    location_label: str = "Bengaluru, IN"
    area_sqm: float = Field(gt=10, default=250.0)


class RoomOut(BaseModel):
    id: str
    site_id: str
    name: str
    zone_type: str
    target_temp_c: float
    device_count: int = 0
    total_kw: float = 0.0


class RoomCreate(BaseModel):
    name: str = Field(min_length=2, max_length=128)
    zone_type: str = "residential"
    target_temp_c: float = Field(ge=15, le=32, default=22.0)


class DeviceOut(BaseModel):
    id: str
    site_id: str
    room_id: str | None
    room_name: str | None = None
    name: str
    category: str
    rated_kw: float
    current_kw: float | None
    reading_available: bool = True
    status: str
    is_on: bool
    mode: str
    priority: int
    manual_override: bool
    schedule_json: dict[str, Any]
    telemetry_note: str
    last_seen_utc: datetime


class DeviceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=128)
    category: str = Field(min_length=2, max_length=48)
    room_id: str | None = None
    rated_kw: float = Field(gt=0, le=500)
    priority: int = Field(ge=1, le=5, default=3)
    mode: str = "Eco-Smart"


class DeviceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=128)
    room_id: str | None = None
    is_on: bool | None = None
    status: str | None = Field(default=None, pattern="^(online|offline|standby)$")
    mode: str | None = None
    priority: int | None = Field(default=None, ge=1, le=5)
    manual_override: bool | None = None
    rated_kw: float | None = Field(default=None, gt=0, le=500)
    schedule_json: dict[str, Any] | None = None
    telemetry_note: str | None = None


class PowerSnapshot(BaseModel):
    site_id: str
    mode: str
    timestamp_utc: datetime
    local_time_str: str
    timezone: str
    currency: str
    currency_symbol: str
    solar_kw: float
    building_load_kw: float
    battery_charge_kw: float
    battery_discharge_kw: float
    grid_import_kw: float
    grid_export_kw: float
    power_balance_error_kw: float
    battery_soc_pct: float
    battery_stored_kwh: float
    battery_reserve_pct: float
    grid_independence_pct: float
    grid_independence_period_label: str
    est_monthly_bill: float
    ai_arbitrage_saved: float
    carbon_saved_kg: float
    online_devices_count: int
    total_devices_count: int
    unavailable_devices_count: int
    active_tariff_rate: float


class EvPlanRequest(BaseModel):
    site_id: str
    target_kwh: float = Field(gt=0, le=200)
    charger_kw: float = Field(gt=0, le=350)
    current_time_local: str = "18:00"
    deadline_local: str = "06:00"
    tariff_plan_id: str | None = None


class EvPlanResponse(BaseModel):
    site_id: str
    currency: str
    currency_symbol: str
    tariff_name: str
    tariff_type: str
    target_kwh: float
    charger_kw: float
    duration_hours: float
    immediate_window: str
    immediate_cost: float
    recommended_window: str
    recommended_start_local: str
    recommended_end_local: str
    recommended_cost: float
    potential_savings: float
    feasible: bool
    reason: str
    hourly_breakdown: list[dict[str, Any]]


class EvApproveRequest(BaseModel):
    site_id: str
    device_id: str | None = None
    target_kwh: float = Field(gt=0, le=200)
    charger_kw: float = Field(gt=0, le=350)
    start_time_local: str
    end_time_local: str
    deadline_local: str
    immediate_cost: float
    scheduled_cost: float
    savings: float


class SolarSurplusRequest(BaseModel):
    site_id: str
    solar_kw: float | None = None
    demand_kw: float | None = None
    pump_kw: float = Field(gt=0, default=2.0)
    task_duration_minutes: int = Field(ge=15, le=360, default=60)
    forecast_sustained: bool = True


class TariffUpdateRequest(BaseModel):
    name: str | None = None
    plan_type: str | None = Field(default=None, pattern="^(tou|flat|slab)$")
    flat_rate: float | None = Field(default=None, ge=0)
    feed_in_rate: float | None = Field(default=None, ge=0)
    fixed_monthly_charge: float | None = Field(default=None, ge=0)
    tou_windows_json: list[dict[str, Any]] | None = None
    slabs_json: list[dict[str, Any]] | None = None


class AutomationRuleCreate(BaseModel):
    site_id: str
    name: str = Field(min_length=2, max_length=128)
    trigger_metric: str
    operator: str = Field(pattern="^(>|>=|<|<=|==)$")
    threshold: float
    action_device_id: str | None = None
    action_type: str = Field(pattern="^(turn_on|turn_off|set_eco|shed)$")
    schedule_window: str = "Always"
    enabled: bool = True


class NexusChatRequest(BaseModel):
    site_id: str
    question: str = Field(min_length=1, max_length=1000)
    language: str = Field(default="en", pattern="^(en|hi)$")


class AppStateUpdate(BaseModel):
    active_site_id: str | None = None
    mode: str | None = Field(default=None, pattern="^(live|reference)$")
    demo_clock_utc: datetime | None = None
    theme: str | None = Field(default=None, pattern="^(dark|light)$")
    language: str | None = Field(default=None, pattern="^(en|hi)$")
    display_currency: str | None = Field(default=None, pattern="^(SITE|USD|INR|EUR)$")
    units: str | None = Field(default=None, pattern="^(metric|imperial)$")
    active_role: str | None = Field(default=None, pattern="^(admin|viewer)$")
    profile_json: dict[str, Any] | None = None
    subscription_json: dict[str, Any] | None = None
