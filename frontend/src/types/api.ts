export interface AppStateData {
  active_site_id: string;
  mode: "live" | "reference";
  demo_clock_utc: string;
  theme: "dark" | "light";
  language: "en" | "hi";
  display_currency: "SITE" | "USD" | "INR" | "EUR";
  units: "metric" | "imperial";
  active_role: "admin" | "viewer";
  profile_json: {
    name?: string;
    role_title?: string;
    email?: string;
    organization?: string;
    avatar_url?: string;
    firebase_uid?: string;
    alerts_email?: boolean;
    alerts_push?: boolean;
  };
  subscription_json: {
    tier?: string;
    billing_cycle?: string;
    price_display?: string;
    max_sites?: number;
    max_nodes?: number;
  };
  fx_rates_from_usd?: Record<string, number>;
}

export interface PowerSnapshot {
  site_id: string;
  mode: "live" | "reference";
  timestamp_utc: string;
  local_time_str: string;
  timezone: string;
  currency: string;
  currency_symbol: string;
  solar_kw: number;
  wind_kw?: number;
  wind_speed_ms?: number;
  ev_load_kw?: number;
  building_load_kw: number;
  battery_charge_kw: number;
  battery_discharge_kw: number;
  grid_import_kw: number;
  grid_export_kw: number;
  conversion_loss_kw?: number;
  power_balance_error_kw: number;
  battery_soc_pct: number;
  battery_stored_kwh: number;
  battery_reserve_pct: number;
  grid_independence_pct: number;
  grid_independence_period_label: string;
  est_monthly_bill: number;
  ai_arbitrage_saved: number;
  carbon_saved_kg: number;
  online_devices_count: number;
  total_devices_count: number;
  unavailable_devices_count: number;
  active_tariff_rate: number;
}

export interface SiteItem {
  id: string;
  name: string;
  subtitle: string;
  site_type: "home" | "commercial" | "microgrid";
  timezone: string;
  currency: string;
  solar_capacity_kw: number;
  battery_capacity_kwh: number;
  battery_soc_pct: number;
  battery_reserve_pct: number;
  battery_max_rate_kw: number;
  feeder_limit_kw: number;
  grid_emission_factor_kg_per_kwh: number;
  location_label: string;
  area_sqm: number;
  snapshot: PowerSnapshot;
}

export interface DeviceItem {
  id: string;
  site_id: string;
  room_id: string | null;
  room_name: string;
  name: string;
  category: string;
  rated_kw: number;
  current_kw: number | null;
  reading_available: boolean;
  status: "online" | "offline" | "standby";
  is_on: boolean;
  mode: string;
  priority: number;
  manual_override: boolean;
  schedule_json: Record<string, unknown>;
  telemetry_note: string;
  last_seen_utc: string;
  history_24h?: { timestamp_utc: string; kw: number }[];
}

export interface RoomItem {
  id: string;
  site_id: string;
  name: string;
  zone_type: string;
  target_temp_c: number;
  device_count: number;
  total_kw: number;
}

export interface TelemetryPoint {
  timestamp_utc: string;
  local_label: string;
  solar_kw: number;
  building_load_kw: number;
  grid_import_kw: number;
  grid_export_kw: number;
  battery_soc_pct: number;
  irradiance_wm2: number;
  temp_c: number;
}

export interface TariffPlanItem {
  id: string;
  site_id: string;
  name: string;
  plan_type: "tou" | "flat" | "slab";
  currency: string;
  currency_symbol: string;
  flat_rate: number;
  feed_in_rate: number;
  fixed_monthly_charge: number;
  tou_windows_json: { label: string; start_hour: number; end_hour: number; rate: number }[];
  slabs_json: { up_to_kwh: number | null; rate: number }[];
  is_active: boolean;
}

export interface EvPlanResult {
  site_id: string;
  currency: string;
  currency_symbol: string;
  tariff_name: string;
  tariff_type: string;
  target_kwh: number;
  charger_kw: number;
  duration_hours: number;
  immediate_window: string;
  immediate_cost: number;
  recommended_window: string;
  recommended_start_local: string;
  recommended_end_local: string;
  recommended_cost: number;
  potential_savings: number;
  feasible: boolean;
  reason: string;
  hourly_breakdown: { time_local: string; rate: number; in_immediate: boolean; in_recommended: boolean }[];
}
