"""Initial EcoSync Nexus schema

Revision ID: 0001_initial
Revises:
Create Date: 2026-12-24 12:00:00
"""
from __future__ import annotations

from alembic import op
import sqlalchemy as sa


revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "app_state",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("active_site_id", sa.String(64), nullable=False),
        sa.Column("mode", sa.String(24), nullable=False),
        sa.Column("demo_clock_utc", sa.DateTime(timezone=True), nullable=False),
        sa.Column("theme", sa.String(16), nullable=False),
        sa.Column("language", sa.String(8), nullable=False),
        sa.Column("display_currency", sa.String(8), nullable=False),
        sa.Column("units", sa.String(16), nullable=False),
        sa.Column("active_role", sa.String(24), nullable=False),
        sa.Column("profile_json", sa.JSON(), nullable=False),
        sa.Column("subscription_json", sa.JSON(), nullable=False),
    )
    op.create_table(
        "sites",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("subtitle", sa.String(256), nullable=False),
        sa.Column("site_type", sa.String(32), nullable=False),
        sa.Column("timezone", sa.String(64), nullable=False),
        sa.Column("currency", sa.String(8), nullable=False),
        sa.Column("solar_capacity_kw", sa.Float(), nullable=False),
        sa.Column("battery_capacity_kwh", sa.Float(), nullable=False),
        sa.Column("battery_soc_pct", sa.Float(), nullable=False),
        sa.Column("battery_reserve_pct", sa.Float(), nullable=False),
        sa.Column("battery_max_rate_kw", sa.Float(), nullable=False),
        sa.Column("feeder_limit_kw", sa.Float(), nullable=False),
        sa.Column("grid_emission_factor_kg_per_kwh", sa.Float(), nullable=False),
        sa.Column("location_label", sa.String(128), nullable=False),
        sa.Column("area_sqm", sa.Float(), nullable=False),
        sa.Column("created_utc", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "rooms",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("site_id", sa.String(64), sa.ForeignKey("sites.id", ondelete="CASCADE"), index=True),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("zone_type", sa.String(64), nullable=False),
        sa.Column("target_temp_c", sa.Float(), nullable=False),
    )
    op.create_table(
        "devices",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("site_id", sa.String(64), sa.ForeignKey("sites.id", ondelete="CASCADE"), index=True),
        sa.Column("room_id", sa.String(64), sa.ForeignKey("rooms.id", ondelete="SET NULL"), nullable=True),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("category", sa.String(48), nullable=False),
        sa.Column("rated_kw", sa.Float(), nullable=False),
        sa.Column("current_kw", sa.Float(), nullable=True),
        sa.Column("status", sa.String(24), nullable=False),
        sa.Column("is_on", sa.Boolean(), nullable=False),
        sa.Column("mode", sa.String(32), nullable=False),
        sa.Column("priority", sa.Integer(), nullable=False),
        sa.Column("manual_override", sa.Boolean(), nullable=False),
        sa.Column("schedule_json", sa.JSON(), nullable=False),
        sa.Column("telemetry_note", sa.String(128), nullable=False),
        sa.Column("last_seen_utc", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "telemetry_intervals",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("site_id", sa.String(64), sa.ForeignKey("sites.id", ondelete="CASCADE"), index=True),
        sa.Column("timestamp_utc", sa.DateTime(timezone=True), index=True),
        sa.Column("solar_kw", sa.Float(), nullable=False),
        sa.Column("building_load_kw", sa.Float(), nullable=False),
        sa.Column("battery_charge_kw", sa.Float(), nullable=False),
        sa.Column("battery_discharge_kw", sa.Float(), nullable=False),
        sa.Column("grid_import_kw", sa.Float(), nullable=False),
        sa.Column("grid_export_kw", sa.Float(), nullable=False),
        sa.Column("battery_soc_pct", sa.Float(), nullable=False),
        sa.Column("irradiance_wm2", sa.Float(), nullable=False),
        sa.Column("temp_c", sa.Float(), nullable=False),
        sa.Column("tariff_rate_per_kwh", sa.Float(), nullable=False),
        sa.Column("is_stale", sa.Boolean(), nullable=False),
    )
    op.create_table(
        "tariff_plans",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("site_id", sa.String(64), sa.ForeignKey("sites.id", ondelete="CASCADE"), index=True),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("plan_type", sa.String(24), nullable=False),
        sa.Column("currency", sa.String(8), nullable=False),
        sa.Column("flat_rate", sa.Float(), nullable=False),
        sa.Column("feed_in_rate", sa.Float(), nullable=False),
        sa.Column("fixed_monthly_charge", sa.Float(), nullable=False),
        sa.Column("tou_windows_json", sa.JSON(), nullable=False),
        sa.Column("slabs_json", sa.JSON(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
    )
    op.create_table(
        "automation_rules",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("site_id", sa.String(64), sa.ForeignKey("sites.id", ondelete="CASCADE"), index=True),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("trigger_metric", sa.String(64), nullable=False),
        sa.Column("operator", sa.String(16), nullable=False),
        sa.Column("threshold", sa.Float(), nullable=False),
        sa.Column("action_device_id", sa.String(64), nullable=True),
        sa.Column("action_type", sa.String(32), nullable=False),
        sa.Column("schedule_window", sa.String(64), nullable=False),
        sa.Column("enabled", sa.Boolean(), nullable=False),
        sa.Column("last_triggered_utc", sa.DateTime(timezone=True), nullable=True),
        sa.Column("trigger_count", sa.Integer(), nullable=False),
    )
    op.create_table(
        "anomaly_alerts",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("site_id", sa.String(64), sa.ForeignKey("sites.id", ondelete="CASCADE"), index=True),
        sa.Column("device_id", sa.String(64), nullable=True),
        sa.Column("timestamp_utc", sa.DateTime(timezone=True), nullable=False),
        sa.Column("severity", sa.String(24), nullable=False),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("rule_name", sa.String(64), nullable=False),
        sa.Column("evidence_json", sa.JSON(), nullable=False),
        sa.Column("status", sa.String(24), nullable=False),
        sa.Column("resolved_note", sa.Text(), nullable=False),
    )
    op.create_table(
        "ev_schedules",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("site_id", sa.String(64), sa.ForeignKey("sites.id", ondelete="CASCADE"), index=True),
        sa.Column("device_id", sa.String(64), nullable=True),
        sa.Column("target_kwh", sa.Float(), nullable=False),
        sa.Column("charger_kw", sa.Float(), nullable=False),
        sa.Column("start_time_local", sa.String(16), nullable=False),
        sa.Column("end_time_local", sa.String(16), nullable=False),
        sa.Column("deadline_local", sa.String(16), nullable=False),
        sa.Column("immediate_cost", sa.Float(), nullable=False),
        sa.Column("scheduled_cost", sa.Float(), nullable=False),
        sa.Column("savings", sa.Float(), nullable=False),
        sa.Column("currency", sa.String(8), nullable=False),
        sa.Column("status", sa.String(24), nullable=False),
        sa.Column("created_utc", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "optimization_proposals",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("site_id", sa.String(64), sa.ForeignKey("sites.id", ondelete="CASCADE"), index=True),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("category", sa.String(32), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("schedule_summary", sa.String(256), nullable=False),
        sa.Column("cost_assumptions", sa.String(256), nullable=False),
        sa.Column("affected_devices_json", sa.JSON(), nullable=False),
        sa.Column("estimated_daily_savings", sa.Float(), nullable=False),
        sa.Column("currency", sa.String(8), nullable=False),
        sa.Column("status", sa.String(24), nullable=False),
        sa.Column("created_utc", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "energy_trade_offers",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("site_id", sa.String(64), sa.ForeignKey("sites.id", ondelete="CASCADE"), index=True),
        sa.Column("peer_name", sa.String(128), nullable=False),
        sa.Column("side", sa.String(16), nullable=False),
        sa.Column("energy_kwh", sa.Float(), nullable=False),
        sa.Column("price_per_kwh", sa.Float(), nullable=False),
        sa.Column("currency", sa.String(8), nullable=False),
        sa.Column("status", sa.String(24), nullable=False),
        sa.Column("created_utc", sa.DateTime(timezone=True), nullable=False),
        sa.Column("matched_utc", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_table(
        "energy_goals",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("site_id", sa.String(64), sa.ForeignKey("sites.id", ondelete="CASCADE"), index=True),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("goal_type", sa.String(32), nullable=False),
        sa.Column("target_value", sa.Float(), nullable=False),
        sa.Column("unit", sa.String(24), nullable=False),
        sa.Column("period", sa.String(24), nullable=False),
        sa.Column("created_utc", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "bill_records",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("site_id", sa.String(64), sa.ForeignKey("sites.id", ondelete="CASCADE"), index=True),
        sa.Column("period_label", sa.String(64), nullable=False),
        sa.Column("total_kwh", sa.Float(), nullable=False),
        sa.Column("solar_offset_kwh", sa.Float(), nullable=False),
        sa.Column("energy_charge", sa.Float(), nullable=False),
        sa.Column("fixed_charge", sa.Float(), nullable=False),
        sa.Column("feed_in_credit", sa.Float(), nullable=False),
        sa.Column("net_amount", sa.Float(), nullable=False),
        sa.Column("currency", sa.String(8), nullable=False),
        sa.Column("status", sa.String(24), nullable=False),
        sa.Column("issued_utc", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "activity_logs",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("site_id", sa.String(64), nullable=False, index=True),
        sa.Column("actor_role", sa.String(24), nullable=False),
        sa.Column("actor_name", sa.String(64), nullable=False),
        sa.Column("action", sa.String(64), nullable=False),
        sa.Column("target", sa.String(128), nullable=False),
        sa.Column("details_json", sa.JSON(), nullable=False),
        sa.Column("timestamp_utc", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "notifications",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("site_id", sa.String(64), nullable=False, index=True),
        sa.Column("severity", sa.String(24), nullable=False),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("link_route", sa.String(128), nullable=False),
        sa.Column("is_read", sa.Boolean(), nullable=False),
        sa.Column("timestamp_utc", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    for table in [
        "notifications", "activity_logs", "bill_records", "energy_goals",
        "energy_trade_offers", "optimization_proposals", "ev_schedules",
        "anomaly_alerts", "automation_rules", "tariff_plans",
        "telemetry_intervals", "devices", "rooms", "sites", "app_state",
    ]:
        op.drop_table(table)
