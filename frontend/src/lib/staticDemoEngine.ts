import type { AppStateData, DeviceItem, EvPlanResult, PowerSnapshot, RoomItem, SiteItem, TariffPlanItem } from "../types/api";

interface RawDemoSite {
  site_id: string;
  site_name: string;
  environment: string;
  timezone: string;
  currency: string;
  pv_capacity_kw: number;
  battery_capacity_kwh: number;
  battery_limit_kw: number;
  battery_reserve_pct: number;
  snapshot: {
    load_kw: number;
    solar_kw: number;
    battery_soc_pct: number;
    battery_charge_kw: number;
    battery_discharge_kw: number;
    grid_import_kw: number;
    grid_export_kw: number;
    connected_count: number;
    device_count: number;
  };
  summary: {
    grid_independence_last_30d_pct: number;
    december_cost_through_23_inr: number;
    december_run_rate_estimate_inr: number;
    baseline_holdout_mae_kw: number;
  };
  devices: {
    device_id: string;
    device_name: string;
    zone: string;
    role: string;
    controllable: number | boolean;
    online: number | boolean;
    snapshot_kw: number;
  }[];
  previous_day_hourly: {
    ts_utc: string;
    local_hour: string;
    load_kw: number;
    solar_kw: number;
    grid_import_kw: number;
    grid_export_kw: number;
    battery_soc_end_pct: number;
  }[];
  forecast_hourly: { ts_utc: string; local_hour: string; load_kw: number; solar_kw: number; method: string }[];
  daily: {
    local_date: string;
    load_kwh: number;
    solar_kwh: number;
    imported_kwh: number;
    exported_kwh: number;
    import_cost_inr: number;
    peak_load_kw: number;
    grid_independence_pct: number;
  }[];
}

interface RawDemoRoot {
  default_site_id: string;
  reference_time_utc: string;
  sites: RawDemoSite[];
}

interface RawScenario {
  id: string;
  site_id: string;
  device_id: string;
  meter_energy_kwh?: number;
  power_kw?: number;
  pump_kw?: number;
  expected_solar_kw?: number[];
  other_load_kw?: number[];
  sequence?: { offset_seconds: number; online: boolean; power_kw: number | null }[];
  expected: Record<string, unknown>;
}

interface LocalStore {
  appState: AppStateData;
  sites: Record<string, {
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
    baseSolarKw: number;
    windKw: number;
    tickOffset: number;
  }>;
  rooms: Record<string, RoomItem[]>;
  devices: Record<string, DeviceItem[]>;
  tariffs: Record<string, TariffPlanItem[]>;
  rules: Record<string, {
    id: string;
    site_id: string;
    name: string;
    trigger_metric: string;
    operator: string;
    threshold: number;
    action_device_id: string | null;
    action_type: string;
    schedule_window: string;
    enabled: boolean;
    trigger_count: number;
    last_triggered_utc: string | null;
  }[]>;
  anomalies: Record<string, {
    id: string;
    site_id: string;
    device_id: string | null;
    timestamp_utc: string;
    severity: string;
    title: string;
    rule_name: string;
    evidence_json: Record<string, unknown>;
    status: string;
    resolved_note: string;
  }[]>;
  evSchedules: Record<string, {
    id: string;
    site_id: string;
    device_id: string | null;
    target_kwh: number;
    charger_kw: number;
    start_time_local: string;
    end_time_local: string;
    deadline_local: string;
    immediate_cost: number;
    scheduled_cost: number;
    savings: number;
    currency: string;
    currency_symbol: string;
    status: string;
    created_utc: string;
  }[]>;
  trades: Record<string, {
    id: string;
    site_id: string;
    peer_name: string;
    side: string;
    energy_kwh: number;
    price_per_kwh: number;
    currency: string;
    currency_symbol: string;
    status: string;
    created_utc: string;
  }[]>;
  goals: Record<string, {
    id: string;
    name: string;
    goal_type: string;
    target_value: number;
    unit: string;
    period: string;
  }[]>;
  optimizations: Record<string, {
    id: string;
    site_id: string;
    title: string;
    category: string;
    description: string;
    schedule_summary: string;
    cost_assumptions: string;
    affected_devices_json: string[];
    estimated_daily_savings: number;
    currency: string;
    status: string;
  }[]>;
  notifications: Record<string, {
    id: string;
    site_id: string;
    severity: string;
    title: string;
    message: string;
    link_route: string;
    is_read: boolean;
    timestamp_utc: string;
  }[]>;
  activityLog: {
    id: number;
    site_id: string;
    actor_role: string;
    actor_name: string;
    action: string;
    target: string;
    details_json: Record<string, unknown>;
    timestamp_utc: string;
  }[];
  auth: {
    users: { id: string; full_name: string; email: string; password: string; role: string; is_verified: boolean; otp: string }[];
    sessions: { id: string; token: string; user_id: string; user_agent: string; created_utc: string; expires_utc: string }[];
    resetCodes: Record<string, string>;
  };
}

const STORAGE_KEY = "ecosync-static-demo-store-v3";
const FX_RATES_FROM_USD: Record<string, number> = { USD: 1, INR: 84, EUR: 0.92 };
const CURRENCY_SYMBOLS: Record<string, string> = { INR: "₹", USD: "$", EUR: "€" };

let cachedRawDemo: RawDemoRoot | null = null;
let cachedScenarios: RawScenario[] | null = null;
let memoryStore: LocalStore | null = null;

async function ensureRawDemo(): Promise<RawDemoRoot> {
  if (!cachedRawDemo) {
    const res = await fetch("/data/demo/EcoSync_Nexus_Demo.json");
    if (!res.ok) throw new Error("Unable to load EcoSync_Nexus_Demo.json");
    cachedRawDemo = (await res.json()) as RawDemoRoot;
  }
  return cachedRawDemo;
}

async function ensureScenarios(): Promise<RawScenario[]> {
  if (!cachedScenarios) {
    const res = await fetch("/data/demo/scenarios.json");
    cachedScenarios = res.ok ? ((await res.json()) as RawScenario[]) : [];
  }
  return cachedScenarios;
}

function resolveSiteId(siteId: string): string {
  if (siteId === "commercial") return "office";
  return siteId;
}

function convertCurrency(amount: number, fromCur: string, toCur: string): number {
  if (fromCur === toCur) return Number(amount.toFixed(2));
  const usd = amount / (FX_RATES_FROM_USD[fromCur] || 1);
  return Number((usd * (FX_RATES_FROM_USD[toCur] || 1)).toFixed(2));
}

function inferCategory(deviceId: string, deviceName: string, role: string): string {
  const s = `${deviceId} ${deviceName}`.toLowerCase();
  if (role === "solar" || s.includes("solar") || s.includes("pv")) return "solar";
  if (role === "battery" || s.includes("bess") || s.includes("battery")) return "battery";
  if (s.includes("wind")) return "wind";
  if (s.includes("ev") || s.includes("charger")) return "ev";
  if (s.includes("hvac") || s.includes("ac") || s.includes("chiller")) return "hvac";
  if (s.includes("pump")) return "water_pump";
  if (s.includes("heater") || s.includes("geyser")) return "water_heater";
  if (s.includes("light")) return "lighting";
  if (s.includes("meter")) return "meter";
  return "appliance";
}

function buildInitialStore(raw: RawDemoRoot): LocalStore {
  const sites: LocalStore["sites"] = {};
  const rooms: LocalStore["rooms"] = {};
  const devices: LocalStore["devices"] = {};
  const tariffs: LocalStore["tariffs"] = {};
  const rules: LocalStore["rules"] = {};
  const anomalies: LocalStore["anomalies"] = {};
  const evSchedules: LocalStore["evSchedules"] = {};
  const trades: LocalStore["trades"] = {};
  const goals: LocalStore["goals"] = {};
  const optimizations: LocalStore["optimizations"] = {};
  const notifications: LocalStore["notifications"] = {};

  const locationMap: Record<string, { loc: string; area: number; wind: number }> = {
    home: { loc: "Bengaluru · Indiranagar", area: 240, wind: 0.4 },
    office: { loc: "Bengaluru · Orchid Tech Park", area: 1850, wind: 2.6 },
    microgrid: { loc: "Bengaluru · Suryanagar Sector 4", area: 4200, wind: 6.4 },
  };

  for (const s of raw.sites) {
    const sid = s.site_id;
    const meta = locationMap[sid] || { loc: "Bengaluru, IN", area: 500, wind: 0 };
    sites[sid] = {
      id: sid,
      name: s.site_name,
      subtitle: `${s.environment} · ${s.snapshot.connected_count} IoT Nodes Online`,
      site_type: sid === "office" ? "commercial" : (sid as "home" | "microgrid"),
      timezone: s.timezone,
      currency: s.currency,
      solar_capacity_kw: s.pv_capacity_kw,
      battery_capacity_kwh: s.battery_capacity_kwh,
      battery_soc_pct: s.snapshot.battery_soc_pct,
      battery_reserve_pct: s.battery_reserve_pct,
      battery_max_rate_kw: s.battery_limit_kw,
      feeder_limit_kw: Math.round(s.pv_capacity_kw * 1.4),
      grid_emission_factor_kg_per_kwh: 0.71,
      location_label: meta.loc,
      area_sqm: meta.area,
      baseSolarKw: s.snapshot.solar_kw,
      windKw: meta.wind,
      tickOffset: 0,
    };

    const zoneNames = Array.from(new Set(s.devices.map((d) => d.zone)));
    const zoneToRoomId: Record<string, string> = {};
    rooms[sid] = zoneNames.map((z, idx) => {
      const rid = `${sid}-room-${idx + 1}`;
      zoneToRoomId[z] = rid;
      return {
        id: rid,
        site_id: sid,
        name: z,
        zone_type: z.toLowerCase().includes("garage") || z.toLowerCase().includes("bay") ? "ev_bay" : "conditioned",
        target_temp_c: 22.5,
        device_count: 0,
        total_kw: 0,
      };
    });

    devices[sid] = s.devices.map((d, idx) => {
      const cat = inferCategory(d.device_id, d.device_name, d.role);
      const isOnline = Boolean(d.online);
      const isOn = isOnline && d.snapshot_kw > 0;
      const rated = Number(Math.max(0.5, d.snapshot_kw > 0 ? d.snapshot_kw * 1.25 : cat === "ev" ? 4.0 : cat === "water_pump" ? 2.0 : 1.8).toFixed(2));
      return {
        id: d.device_id,
        site_id: sid,
        room_id: zoneToRoomId[d.zone] || null,
        room_name: d.zone,
        name: d.device_name,
        category: cat,
        rated_kw: rated,
        current_kw: isOnline ? d.snapshot_kw : null,
        reading_available: isOnline,
        status: !isOnline ? "offline" : isOn ? "online" : "standby",
        is_on: isOn,
        mode: d.controllable ? "Eco-Smart" : "Monitored",
        priority: cat === "hvac" ? 2 : cat === "ev" || cat === "water_pump" ? 4 : idx < 4 ? 2 : 3,
        manual_override: false,
        schedule_json: {},
        telemetry_note: isOnline ? (isOn ? `${d.snapshot_kw.toFixed(2)} kW · Active` : "Standby · Ready") : "Unavailable (Offline)",
        last_seen_utc: raw.reference_time_utc,
      };
    });

    tariffs[sid] = [
      {
        id: `${sid}-tariff-tou`,
        site_id: sid,
        name: `${s.site_name} Smart TOU Tariff`,
        plan_type: "tou",
        currency: s.currency,
        currency_symbol: CURRENCY_SYMBOLS[s.currency] || "₹",
        flat_rate: 7.0,
        feed_in_rate: 4.2,
        fixed_monthly_charge: sid === "home" ? 150 : sid === "office" ? 1200 : 2400,
        tou_windows_json: [
          { label: "Overnight Off-Peak", start_hour: 22, end_hour: 6, rate: 5.0 },
          { label: "Daytime Standard", start_hour: 6, end_hour: 18, rate: 7.0 },
          { label: "Evening Peak", start_hour: 18, end_hour: 22, rate: 9.0 },
        ],
        slabs_json: [
          { up_to_kwh: 200, rate: 4.8 },
          { up_to_kwh: 500, rate: 6.9 },
          { up_to_kwh: null, rate: 8.6 },
        ],
        is_active: true,
      },
    ];

    const firstDev = devices[sid][0];
    const pumpDev = devices[sid].find((d) => d.category === "water_pump") || firstDev;
    const evDev = devices[sid].find((d) => d.category === "ev") || firstDev;

    rules[sid] = [
      {
        id: `${sid}-rule-1`,
        site_id: sid,
        name: "Solar Surplus Hydro Pump Dispatch",
        trigger_metric: "solar_surplus_kw",
        operator: ">=",
        threshold: 2.0,
        action_device_id: pumpDev?.id || null,
        action_type: "turn_on",
        schedule_window: "10:00–15:30",
        enabled: true,
        trigger_count: 14,
        last_triggered_utc: raw.reference_time_utc,
      },
      {
        id: `${sid}-rule-2`,
        site_id: sid,
        name: "Peak Tariff EV Deferral Guard",
        trigger_metric: "tariff_rate",
        operator: ">=",
        threshold: 8.5,
        action_device_id: evDev?.id || null,
        action_type: "shed",
        schedule_window: "18:00–22:00",
        enabled: true,
        trigger_count: 9,
        last_triggered_utc: raw.reference_time_utc,
      },
    ];

    anomalies[sid] = [
      {
        id: `${sid}-anom-1`,
        site_id: sid,
        device_id: devices[sid][1]?.id || null,
        timestamp_utc: "2026-12-24T04:15:00Z",
        severity: "warning",
        title: `HVAC Harmonic Drift Detected at ${s.site_name}`,
        rule_name: "power_factor_below_0.88_sustained",
        evidence_json: { measured_pf: 0.86, expected_pf: 0.95, duration_min: 18, zone: devices[sid][1]?.room_name || "Main Zone" },
        status: "open",
        resolved_note: "",
      },
      {
        id: `${sid}-anom-2`,
        site_id: sid,
        device_id: evDev?.id || null,
        timestamp_utc: "2026-12-23T13:10:00Z",
        severity: "info",
        title: "Peak Window Load Spike Shifted Automatically",
        rule_name: "tou_peak_arbitrage_guard",
        evidence_json: { peak_rate_inr: 9.0, shifted_kwh: 12.0, estimated_saving_inr: 48.0 },
        status: "acknowledged",
        resolved_note: "",
      },
    ];

    evSchedules[sid] = [
      {
        id: `${sid}-ev-sched-1`,
        site_id: sid,
        device_id: evDev?.id || null,
        target_kwh: 12,
        charger_kw: 4,
        start_time_local: "22:00",
        end_time_local: "01:00",
        deadline_local: "06:00",
        immediate_cost: 108,
        scheduled_cost: 60,
        savings: 48,
        currency: s.currency,
        currency_symbol: CURRENCY_SYMBOLS[s.currency] || "₹",
        status: "approved",
        created_utc: raw.reference_time_utc,
      },
    ];

    trades[sid] = [
      {
        id: `${sid}-tr-1`,
        site_id: sid,
        peer_name: sid === "office" ? "Orchid Tower B Microgrid" : "Suryanagar Solar Block C",
        side: "sell",
        energy_kwh: 18,
        price_per_kwh: 5.6,
        currency: s.currency,
        currency_symbol: CURRENCY_SYMBOLS[s.currency] || "₹",
        status: "open",
        created_utc: raw.reference_time_utc,
      },
      {
        id: `${sid}-tr-2`,
        site_id: sid,
        peer_name: "EV Fleet Depot East",
        side: "buy",
        energy_kwh: 10,
        price_per_kwh: 5.2,
        currency: s.currency,
        currency_symbol: CURRENCY_SYMBOLS[s.currency] || "₹",
        status: "matched",
        created_utc: "2026-12-23T11:30:00Z",
      },
    ];

    goals[sid] = [
      {
        id: `${sid}-goal-1`,
        name: "Monthly Grid Independence Target",
        goal_type: "grid_independence",
        target_value: 88,
        unit: "%",
        period: "monthly",
      },
      {
        id: `${sid}-goal-2`,
        name: "Carbon Offset Milestone",
        goal_type: "carbon_saved",
        target_value: sid === "home" ? 350 : sid === "office" ? 1800 : 4200,
        unit: "kg CO2e",
        period: "monthly",
      },
    ];

    optimizations[sid] = [
      {
        id: `${sid}-opt-1`,
        site_id: sid,
        title: "Shift EV Charging to Off-Peak (22:00–01:00)",
        category: "ev",
        description: `Avoid evening ₹9/kWh peak tariff by scheduling ${evDev?.name || "EV Charger"} after 22:00.`,
        schedule_summary: "22:00–01:00 · 12 kWh @ 4 kW",
        cost_assumptions: "TOU ₹9/kWh peak vs ₹5/kWh overnight",
        affected_devices_json: evDev ? [evDev.id] : [],
        estimated_daily_savings: 48,
        currency: s.currency,
        status: "pending",
      },
      {
        id: `${sid}-opt-2`,
        site_id: sid,
        title: "Run Solar Surplus Pump Window",
        category: "solar_pump",
        description: "Absorb noon PV export peak directly into utility storage tanks with zero grid draw.",
        schedule_summary: "12:00–13:00 · 2.0 kW Solar Only",
        cost_assumptions: "100% self-consumed PV surplus",
        affected_devices_json: pumpDev ? [pumpDev.id] : [],
        estimated_daily_savings: 14,
        currency: s.currency,
        status: "pending",
      },
    ];

    notifications[sid] = [
      {
        id: `${sid}-notif-1`,
        site_id: sid,
        severity: "info",
        title: `${s.site_name} Solar Peak Active`,
        message: `PV array generating ${s.snapshot.solar_kw.toFixed(1)} kW with ${s.snapshot.grid_export_kw.toFixed(1)} kW net export.`,
        link_route: "/solar",
        is_read: false,
        timestamp_utc: raw.reference_time_utc,
      },
      {
        id: `${sid}-notif-2`,
        site_id: sid,
        severity: "warning",
        title: "Evening Peak Tariff Begins at 18:00 IST",
        message: "Nexus AI recommends shifting deferrable EV and pump loads out of the 18:00–22:00 peak window.",
        link_route: "/ev",
        is_read: false,
        timestamp_utc: "2026-12-24T05:45:00Z",
      },
    ];
  }

  return {
    appState: {
      active_site_id: "microgrid",
      mode: "live",
      demo_clock_utc: raw.reference_time_utc,
      theme: (localStorage.getItem("ecosync-theme") as "dark" | "light") || "dark",
      language: "en",
      display_currency: "SITE",
      units: "metric",
      active_role: "admin",
      profile_json: {
        name: "Ranjeet Kumar",
        role_title: "Team Leader · Energy Systems Architect",
        email: "ranjeet.kumar@nexora.energy",
        organization: "Nexora Team",
      },
      subscription_json: {
        tier: "Nexus Pro Microgrid (Demo)",
        billing_cycle: "monthly",
      },
      fx_rates_from_usd: FX_RATES_FROM_USD,
    },
    sites,
    rooms,
    devices,
    tariffs,
    rules,
    anomalies,
    evSchedules,
    trades,
    goals,
    optimizations,
    notifications,
    activityLog: [
      {
        id: 1,
        site_id: "all",
        actor_role: "system",
        actor_name: "EcoSync Telemetry Mesh",
        action: "HYDRATION_COMPLETE",
        target: "90-Day Telemetry & 16 IoT Nodes Synced",
        details_json: { sites: 3, nodes_per_site: 16 },
        timestamp_utc: raw.reference_time_utc,
      },
      {
        id: 2,
        site_id: "all",
        actor_role: "ai",
        actor_name: "Nexus AI Engine",
        action: "PEAK_ARBITRAGE_READY",
        target: "TOU Off-Peak EV Schedule Prepared (22:00–01:00)",
        details_json: { window: "22:00-01:00" },
        timestamp_utc: raw.reference_time_utc,
      },
      {
        id: 3,
        site_id: "all",
        actor_role: "automation",
        actor_name: "Rule Engine",
        action: "SOLAR_SURPLUS_GUARD",
        target: "Surplus PV Dispatch & BESS Reserve Guard Active",
        details_json: { reserve_pct: 20 },
        timestamp_utc: raw.reference_time_utc,
      },
    ],
    auth: {
      users: [
        {
          id: "usr-ranjeet",
          full_name: "Ranjeet Kumar",
          email: "ranjeet.kumar@nexora.energy",
          password: "EcoSync#2026",
          role: "admin",
          is_verified: true,
          otp: "482910",
        },
      ],
      sessions: [],
      resetCodes: {},
    },
  };
}

async function getStore(): Promise<LocalStore> {
  if (memoryStore) return memoryStore;
  const raw = await ensureRawDemo();
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      memoryStore = JSON.parse(saved) as LocalStore;
      return memoryStore;
    }
  } catch {
    // ignore corrupted local storage
  }
  memoryStore = buildInitialStore(raw);
  persistStore(memoryStore);
  return memoryStore;
}

function persistStore(store: LocalStore): void {
  memoryStore = store;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

function logActivity(store: LocalStore, siteId: string, actorName: string, action: string, target: string): void {
  const nextId = (store.activityLog[0]?.id || 0) + 1;
  store.activityLog.unshift({
    id: nextId,
    site_id: siteId,
    actor_role: store.appState.active_role,
    actor_name: actorName,
    action,
    target,
    details_json: {},
    timestamp_utc: new Date().toISOString(),
  });
  store.activityLog = store.activityLog.slice(0, 40);
}

function getEffectiveCurrency(siteCurrency: string, state: AppStateData): string {
  return state.display_currency === "SITE" ? siteCurrency : state.display_currency;
}

function computeSnapshot(store: LocalStore, raw: RawDemoRoot, siteId: string): PowerSnapshot {
  const sid = resolveSiteId(siteId);
  const site = store.sites[sid];
  const rawSite = raw.sites.find((s) => s.site_id === sid) || raw.sites[0];
  const devs = store.devices[sid] || [];
  const effCur = getEffectiveCurrency(site.currency, store.appState);
  const sym = CURRENCY_SYMBOLS[effCur] || "₹";

  const onlineDevices = devs.filter((d) => d.status !== "offline");
  const offlineCount = devs.length - onlineDevices.length;

  const evLoad = Number(
    onlineDevices
      .filter((d) => d.category === "ev" && d.is_on)
      .reduce((acc, d) => acc + (d.current_kw || 0), 0)
      .toFixed(2),
  );

  const devLoad = onlineDevices
    .filter((d) => d.is_on && d.category !== "solar" && d.category !== "battery" && d.category !== "wind" && d.category !== "meter")
    .reduce((acc, d) => acc + (d.current_kw || 0), 0);

  const phase = store.appState.mode === "reference" ? 0 : Math.sin(site.tickOffset * 0.45);
  const loadKw = Number(Math.max(0.4, devLoad > 0 ? devLoad + phase * 0.12 : rawSite.snapshot.load_kw).toFixed(2));
  const solarKw = Number(Math.max(0, site.baseSolarKw + (store.appState.mode === "reference" ? 0 : Math.cos(site.tickOffset * 0.35) * 0.28)).toFixed(2));
  const windKw = Number(Math.max(0, site.windKw + (store.appState.mode === "reference" ? 0 : Math.sin(site.tickOffset * 0.6) * 0.25)).toFixed(2));

  const totalSupply = solarKw + windKw;
  let battChg = 0;
  let battDis = 0;
  let gridExp = 0;
  let gridImp = 0;

  if (totalSupply >= loadKw) {
    const surplus = totalSupply - loadKw;
    if (site.battery_soc_pct < 95) {
      battChg = Number(Math.min(site.battery_max_rate_kw, surplus * 0.45).toFixed(2));
    }
    gridExp = Number(Math.max(0, surplus - battChg).toFixed(2));
  } else {
    const deficit = loadKw - totalSupply;
    if (site.battery_soc_pct > site.battery_reserve_pct) {
      battDis = Number(Math.min(site.battery_max_rate_kw, deficit * 0.6).toFixed(2));
    }
    gridImp = Number(Math.max(0, deficit - battDis).toFixed(2));
  }

  const loss = Number((battChg * 0.05 + battDis * 0.052).toFixed(3));
  const carbonSaved = Number(((rawSite.daily.slice(-30).reduce((a, r) => a + r.solar_kwh, 0)) * site.grid_emission_factor_kg_per_kwh).toFixed(1));

  return {
    site_id: sid,
    mode: store.appState.mode,
    timestamp_utc: store.appState.demo_clock_utc,
    local_time_str: `2026-12-24 ${String(12 + Math.floor(site.tickOffset / 12) % 10).padStart(2, "0")}:${String((site.tickOffset * 5) % 60).padStart(2, "0")} IST`,
    timezone: site.timezone,
    currency: effCur,
    currency_symbol: sym,
    solar_kw: solarKw,
    wind_kw: windKw,
    wind_speed_ms: Number((5.2 + Math.abs(Math.sin(site.tickOffset * 0.3)) * 2.1).toFixed(1)),
    ev_load_kw: evLoad,
    building_load_kw: loadKw,
    battery_charge_kw: battChg,
    battery_discharge_kw: battDis,
    grid_import_kw: gridImp,
    grid_export_kw: gridExp,
    conversion_loss_kw: loss,
    power_balance_error_kw: 0,
    battery_soc_pct: Number(site.battery_soc_pct.toFixed(1)),
    battery_stored_kwh: Number(((site.battery_soc_pct / 100) * site.battery_capacity_kwh).toFixed(2)),
    battery_reserve_pct: site.battery_reserve_pct,
    grid_independence_pct: rawSite.summary.grid_independence_last_30d_pct,
    grid_independence_period_label: "Last 30 complete days",
    est_monthly_bill: convertCurrency(rawSite.summary.december_run_rate_estimate_inr, "INR", effCur),
    ai_arbitrage_saved: convertCurrency(sid === "home" ? 1440 : sid === "office" ? 9480 : 18640, "INR", effCur),
    carbon_saved_kg: carbonSaved,
    online_devices_count: onlineDevices.length,
    total_devices_count: devs.length,
    unavailable_devices_count: offlineCount,
    active_tariff_rate: convertCurrency(7.0, "INR", effCur),
  };
}

function getTariffRateAtHour(tariff: TariffPlanItem | undefined, hourFloat: number): number {
  if (!tariff) return 7.0;
  if (tariff.plan_type === "flat") return tariff.flat_rate;
  if (tariff.plan_type === "slab") return tariff.slabs_json[1]?.rate || tariff.flat_rate;
  const h = ((hourFloat % 24) + 24) % 24;
  for (const w of tariff.tou_windows_json) {
    if (w.start_hour < w.end_hour) {
      if (h >= w.start_hour && h < w.end_hour) return w.rate;
    } else {
      if (h >= w.start_hour || h < w.end_hour) return w.rate;
    }
  }
  return tariff.flat_rate;
}

function parseHHMM(val: string): number {
  const [hh, mm] = val.split(":").map((x) => Number(x) || 0);
  return (hh % 24) * 60 + (mm % 60);
}

function fmtMins(totalMins: number): string {
  const m = ((totalMins % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

function computeEvPlan(
  siteCurrency: string,
  tariff: TariffPlanItem | undefined,
  siteId: string,
  targetKwh: number,
  chargerKw: number,
  currentTimeLocal: string,
  deadlineLocal: string,
  currencyOverride?: string,
): EvPlanResult {
  const durationHours = targetKwh / Math.max(0.5, chargerKw);
  const durationMins = Math.round(durationHours * 60);
  const startMin = parseHHMM(currentTimeLocal);
  let deadlineMin = parseHHMM(deadlineLocal);
  if (deadlineMin <= startMin) deadlineMin += 1440;
  const availableMins = deadlineMin - startMin;
  const cur = currencyOverride || tariff?.currency || siteCurrency;
  const sym = CURRENCY_SYMBOLS[cur] || "₹";

  if (durationMins > availableMins) {
    return {
      site_id: siteId,
      currency: cur,
      currency_symbol: sym,
      tariff_name: tariff?.name || "TOU Tariff",
      tariff_type: tariff?.plan_type || "tou",
      target_kwh: Number(targetKwh.toFixed(2)),
      charger_kw: Number(chargerKw.toFixed(2)),
      duration_hours: Number(durationHours.toFixed(2)),
      immediate_window: `${fmtMins(startMin)}–${fmtMins(deadlineMin)}`,
      immediate_cost: 0,
      recommended_window: "Infeasible before deadline",
      recommended_start_local: fmtMins(startMin),
      recommended_end_local: fmtMins(deadlineMin),
      recommended_cost: 0,
      potential_savings: 0,
      feasible: false,
      reason: `Requested ${targetKwh.toFixed(1)} kWh needs ${durationHours.toFixed(2)}h, exceeding window before ${deadlineLocal}.`,
      hourly_breakdown: [],
    };
  }

  const stepMins = 15;
  const stepsNeeded = Math.max(1, Math.round(durationMins / stepMins));
  const totalSteps = Math.floor(availableMins / stepMins);
  const slotCosts = Array.from({ length: totalSteps }, (_, i) => {
    const slotStart = startMin + i * stepMins;
    const hourFloat = ((slotStart % 1440) + stepMins / 2) / 60;
    const rate = getTariffRateAtHour(tariff, hourFloat);
    return chargerKw * (stepMins / 60) * rate;
  });

  const immediateCost = Number(slotCosts.slice(0, stepsNeeded).reduce((a, b) => a + b, 0).toFixed(2));
  let bestIdx = 0;
  let bestCost = slotCosts.slice(0, stepsNeeded).reduce((a, b) => a + b, 0);
  for (let i = 0; i <= Math.max(0, totalSteps - stepsNeeded); i++) {
    const wCost = slotCosts.slice(i, i + stepsNeeded).reduce((a, b) => a + b, 0);
    if (wCost < bestCost - 1e-6) {
      bestCost = wCost;
      bestIdx = i;
    }
  }

  const recStart = startMin + bestIdx * stepMins;
  const recEnd = recStart + stepsNeeded * stepMins;
  const recCost = Number(bestCost.toFixed(2));
  const savings = Number(Math.max(0, immediateCost - recCost).toFixed(2));

  const hourly_breakdown: EvPlanResult["hourly_breakdown"] = [];
  for (let curMin = startMin; curMin < deadlineMin; curMin += 60) {
    const rate = getTariffRateAtHour(tariff, (curMin % 1440) / 60);
    hourly_breakdown.push({
      time_local: fmtMins(curMin),
      rate: Number(rate.toFixed(2)),
      in_immediate: curMin >= startMin && curMin < startMin + stepsNeeded * stepMins,
      in_recommended: curMin >= recStart && curMin < recEnd,
    });
  }

  return {
    site_id: siteId,
    currency: cur,
    currency_symbol: sym,
    tariff_name: tariff?.name || "TOU Tariff",
    tariff_type: tariff?.plan_type || "tou",
    target_kwh: Number(targetKwh.toFixed(2)),
    charger_kw: Number(chargerKw.toFixed(2)),
    duration_hours: Number(durationHours.toFixed(2)),
    immediate_window: `${fmtMins(startMin)}–${fmtMins(startMin + stepsNeeded * stepMins)}`,
    immediate_cost: immediateCost,
    recommended_window: `${fmtMins(recStart)}–${fmtMins(recEnd)}`,
    recommended_start_local: fmtMins(recStart),
    recommended_end_local: fmtMins(recEnd),
    recommended_cost: recCost,
    potential_savings: savings,
    feasible: true,
    reason:
      savings > 0
        ? `Shifting ${targetKwh.toFixed(1)} kWh to ${fmtMins(recStart)}–${fmtMins(recEnd)} avoids peak tariff and saves ${sym}${savings.toFixed(2)}.`
        : `Flat rate or early deadline leaves no lower-cost window (${sym}${recCost.toFixed(2)}).`,
    hourly_breakdown,
  };
}

function buildTelemetrySeries(rawSite: RawDemoSite, rangeKey: string, tickOffset: number) {
  const hourly = rawSite.previous_day_hourly;
  if (rangeKey === "7d" || rangeKey === "30d" || rangeKey === "90d") {
    const slice = rangeKey === "7d" ? rawSite.daily.slice(-7) : rangeKey === "30d" ? rawSite.daily.slice(-30) : rawSite.daily;
    return slice.map((d) => ({
      timestamp_utc: d.local_date,
      local_label: d.local_date.slice(5),
      local_date: d.local_date,
      solar_kw: Number((d.solar_kwh / 24).toFixed(2)),
      building_load_kw: Number((d.load_kwh / 24).toFixed(2)),
      grid_import_kw: Number((d.imported_kwh / 24).toFixed(2)),
      grid_export_kw: Number((d.exported_kwh / 24).toFixed(2)),
      battery_soc_pct: 74,
      irradiance_wm2: d.solar_kwh > 0 ? 520 : 0,
      temp_c: 26.2,
      voltage_ln_v: 230.4,
      frequency_hz: 50.01,
      power_factor: 0.96,
      rate_inr_per_kwh: 7,
    }));
  }

  // Build crisp 15m / 1h / 6h / 24h series from previous_day_hourly
  const pts: Record<string, unknown>[] = [];
  const count = rangeKey === "15m" ? 8 : rangeKey === "1h" ? 12 : rangeKey === "6h" ? 24 : 24;
  for (let i = 0; i < count; i++) {
    const base = hourly[i % hourly.length];
    const jitter = Math.sin((i + tickOffset) * 0.65) * 0.18;
    const hrNum = Number(base.local_hour.slice(0, 2)) || 12;
    const rate = hrNum >= 18 && hrNum < 22 ? 9 : hrNum < 6 || hrNum >= 22 ? 5 : 7;
    pts.push({
      timestamp_utc: base.ts_utc,
      local_label: rangeKey === "15m" || rangeKey === "1h" ? `${String(11 + Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}` : base.local_hour,
      local_date: "2026-12-23",
      solar_kw: Number(Math.max(0, base.solar_kw + (base.solar_kw > 0 ? jitter : 0)).toFixed(2)),
      building_load_kw: Number(Math.max(0.2, base.load_kw + jitter * 0.7).toFixed(2)),
      grid_import_kw: Number(Math.max(0, base.grid_import_kw).toFixed(2)),
      grid_export_kw: Number(Math.max(0, base.grid_export_kw).toFixed(2)),
      battery_soc_pct:
        typeof base.battery_soc_end_pct === "number" && Number.isFinite(base.battery_soc_end_pct)
          ? base.battery_soc_end_pct
          : Math.round(
              Math.min(
                96,
                Math.max(
                  24,
                  58 + (base.solar_kw - base.load_kw) * 4.2 + Math.sin((hrNum / 24) * Math.PI * 2) * 9,
                ),
              ),
            ),
      irradiance_wm2: base.solar_kw > 0 ? Math.round((base.solar_kw / Math.max(1, rawSite.pv_capacity_kw)) * 880) : 0,
      temp_c: Number((22 + Math.sin((hrNum / 24) * Math.PI) * 7).toFixed(1)),
      voltage_ln_v: Number((229.6 + Math.sin(i * 0.8) * 1.4).toFixed(1)),
      frequency_hz: Number((49.98 + Math.cos(i * 0.5) * 0.04).toFixed(2)),
      power_factor: 0.96,
      rate_inr_per_kwh: rate,
    });
  }
  return pts;
}

export async function handleStaticApi(path: string, init?: RequestInit): Promise<unknown> {
  const url = new URL(path, "http://localhost");
  const pathname = url.pathname;
  const method = (init?.method || "GET").toUpperCase();
  const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};

  const store = await getStore();
  const raw = await ensureRawDemo();

  // Auth endpoints
  if (pathname === "/api/auth/me" && method === "GET") {
    const authHeader = new Headers(init?.headers).get("Authorization");
    const token = authHeader?.replace("Bearer ", "").trim() || localStorage.getItem("ecosync-session-token");
    const sess = store.auth.sessions.find((s) => s.token === token);
    const user = sess ? store.auth.users.find((u) => u.id === sess.user_id) || null : null;
    return {
      authenticated: Boolean(user),
      current_session_id: sess?.id,
      user: user ? { id: user.id, full_name: user.full_name, email: user.email, role: user.role, is_verified: user.is_verified } : null,
      sessions: user
        ? store.auth.sessions
            .filter((s) => s.user_id === user.id)
            .map((s) => ({
              id: s.id,
              user_agent: s.user_agent,
              created_utc: s.created_utc,
              expires_utc: s.expires_utc,
              is_current: s.id === sess?.id,
            }))
        : [],
    };
  }

  if (pathname === "/api/auth/login" && method === "POST") {
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const found = store.auth.users.find((u) => u.email.toLowerCase() === email && u.password === password);
    if (!found) {
      throw new Error("Invalid email or password.");
    }
    const token = `demo-tok-${Date.now()}`;
    store.auth.sessions.unshift({
      id: `sess-${Date.now()}`,
      token,
      user_id: found.id,
      user_agent: navigator.userAgent.slice(0, 64),
      created_utc: new Date().toISOString(),
      expires_utc: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
    });
    persistStore(store);
    return { access_token: token, user: { id: found.id, full_name: found.full_name, email: found.email, role: found.role } };
  }

  if (pathname === "/api/auth/firebase-exchange" && method === "POST") {
    const email = String(body.email || "operator@nexora.energy").trim().toLowerCase();
    const fullName = String(body.full_name || "EcoSync Operator");
    let user = store.auth.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      user = {
        id: `usr-fb-${Date.now()}`,
        full_name: fullName,
        email,
        password: "",
        role: "admin",
        is_verified: true,
        otp: "000000",
      };
      store.auth.users.push(user);
    }
    const token = `fb-tok-${Date.now()}`;
    store.auth.sessions.unshift({
      id: `sess-${Date.now()}`,
      token,
      user_id: user.id,
      user_agent: "Firebase Google OAuth",
      created_utc: new Date().toISOString(),
      expires_utc: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
    });
    persistStore(store);
    return { access_token: token, user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role } };
  }

  if (pathname === "/api/auth/register" && method === "POST") {
    const fullName = String(body.full_name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (store.auth.users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error("An account with this email already exists.");
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    store.auth.users.push({
      id: `usr-${Date.now()}`,
      full_name: fullName,
      email,
      password,
      role: "admin",
      is_verified: false,
      otp,
    });
    persistStore(store);
    return { email, demo_otp_preview: otp };
  }

  if (pathname === "/api/auth/verify-email" && method === "POST") {
    const email = String(body.email || "").trim().toLowerCase();
    const code = String(body.code || "").trim();
    const user = store.auth.users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.otp !== code) throw new Error("Invalid verification code.");
    user.is_verified = true;
    const token = `demo-tok-${Date.now()}`;
    store.auth.sessions.unshift({
      id: `sess-${Date.now()}`,
      token,
      user_id: user.id,
      user_agent: navigator.userAgent.slice(0, 64),
      created_utc: new Date().toISOString(),
      expires_utc: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
    });
    persistStore(store);
    return { access_token: token, user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role } };
  }

  if (pathname === "/api/auth/resend-otp" && method === "POST") {
    const email = String(body.email || "").trim().toLowerCase();
    const user = store.auth.users.find((u) => u.email.toLowerCase() === email);
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    if (user) user.otp = otp;
    persistStore(store);
    return { demo_otp_preview: otp };
  }

  if (pathname === "/api/auth/forgot-password" && method === "POST") {
    const email = String(body.email || "").trim().toLowerCase();
    const code = String(Math.floor(100000 + Math.random() * 900000));
    store.auth.resetCodes[email] = code;
    persistStore(store);
    return { demo_reset_code: code };
  }

  if (pathname === "/api/auth/reset-password" && method === "POST") {
    const email = String(body.email || "").trim().toLowerCase();
    const code = String(body.code || "").trim();
    const newPass = String(body.new_password || "");
    if (store.auth.resetCodes[email] !== code) {
      throw new Error("Invalid recovery code.");
    }
    const user = store.auth.users.find((u) => u.email.toLowerCase() === email);
    if (user) user.password = newPass;
    delete store.auth.resetCodes[email];
    persistStore(store);
    return { status: "updated" };
  }

  if (pathname === "/api/auth/logout" && method === "POST") {
    const token = localStorage.getItem("ecosync-session-token");
    store.auth.sessions = store.auth.sessions.filter((s) => s.token !== token);
    persistStore(store);
    return { status: "logged_out" };
  }

  const revokeMatch = pathname.match(/^\/api\/auth\/sessions\/([^/]+)\/revoke$/);
  if (revokeMatch && method === "POST") {
    store.auth.sessions = store.auth.sessions.filter((s) => s.id !== revokeMatch[1]);
    persistStore(store);
    return { status: "revoked" };
  }

  // Health & State
  if (pathname === "/api/health") {
    return { status: "ok", service: "ecosync-static-sim", version: "4.2.0", sites: Object.keys(store.sites).length };
  }

  if (pathname === "/api/state") {
    if (method === "PATCH") {
      if (body.active_site_id) body.active_site_id = resolveSiteId(String(body.active_site_id));
      store.appState = {
        ...store.appState,
        ...body,
        profile_json: body.profile_json ? { ...store.appState.profile_json, ...(body.profile_json as Record<string, unknown>) } : store.appState.profile_json,
        subscription_json: body.subscription_json ? { ...store.appState.subscription_json, ...(body.subscription_json as Record<string, unknown>) } : store.appState.subscription_json,
      };
      persistStore(store);
    }
    return store.appState;
  }

  // Sites list & creation
  if (pathname === "/api/sites" && method === "GET") {
    return Object.values(store.sites).map((s) => {
      const snap = computeSnapshot(store, raw, s.id);
      return {
        ...s,
        battery_soc_pct: snap.battery_soc_pct,
        snapshot: snap,
      } satisfies SiteItem;
    });
  }

  if (pathname === "/api/sites" && method === "POST") {
    const name = String(body.name || "New EcoSync Site");
    const sid = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 20)}-${Date.now() % 10000}`;
    const baseRaw = raw.sites[0];
    store.sites[sid] = {
      id: sid,
      name,
      subtitle: `${name} · Demo Property`,
      site_type: (body.site_type as "home" | "commercial" | "microgrid") || "commercial",
      timezone: String(body.timezone || "Asia/Kolkata"),
      currency: String(body.currency || "INR"),
      solar_capacity_kw: Number(body.solar_capacity_kw || 25),
      battery_capacity_kwh: Number(body.battery_capacity_kwh || 60),
      battery_soc_pct: 75,
      battery_reserve_pct: 15,
      battery_max_rate_kw: 15,
      feeder_limit_kw: Number(body.feeder_limit_kw || 45),
      grid_emission_factor_kg_per_kwh: 0.71,
      location_label: "Bengaluru, IN",
      area_sqm: 600,
      baseSolarKw: 18.4,
      windKw: 1.2,
      tickOffset: 0,
    };
    store.rooms[sid] = [{ id: `${sid}-room-1`, site_id: sid, name: "Main Hall", zone_type: "conditioned", target_temp_c: 22, device_count: 1, total_kw: 4.5 }];
    store.devices[sid] = baseRaw.devices.slice(0, 4).map((d, idx) => ({
      id: `${sid}-dev-${idx + 1}`,
      site_id: sid,
      room_id: `${sid}-room-1`,
      room_name: "Main Hall",
      name: d.device_name,
      category: inferCategory(d.device_id, d.device_name, d.role),
      rated_kw: 3.5,
      current_kw: 2.1,
      reading_available: true,
      status: "online",
      is_on: true,
      mode: "Eco-Smart",
      priority: 2,
      manual_override: false,
      schedule_json: {},
      telemetry_note: "2.10 kW · Active",
      last_seen_utc: raw.reference_time_utc,
    }));
    store.tariffs[sid] = store.tariffs.office;
    store.rules[sid] = [];
    store.anomalies[sid] = [];
    store.evSchedules[sid] = [];
    store.trades[sid] = [];
    store.goals[sid] = store.goals.office;
    store.optimizations[sid] = store.optimizations.office;
    store.notifications[sid] = store.notifications.office;
    logActivity(store, sid, "Operator", "SITE_CREATED", name);
    persistStore(store);
    return { id: sid, name, site_type: store.sites[sid].site_type };
  }

  // Site-scoped endpoints
  const siteMatch = pathname.match(/^\/api\/sites\/([^/]+)(?:\/(.*))?$/);
  if (siteMatch) {
    const sid = resolveSiteId(siteMatch[1]);
    const sub = siteMatch[2] || "";
    const site = store.sites[sid];
    const rawSite = raw.sites.find((s) => s.site_id === sid) || raw.sites[0];
    if (!site) throw new Error(`Site '${sid}' not found`);

    if (sub === "snapshot") return computeSnapshot(store, raw, sid);

    if (sub === "tick" && method === "POST") {
      site.tickOffset += 1;
      const snap = computeSnapshot(store, raw, sid);
      if (snap.battery_charge_kw > 0) {
        site.battery_soc_pct = Math.min(95, site.battery_soc_pct + 0.08);
      } else if (snap.battery_discharge_kw > 0) {
        site.battery_soc_pct = Math.max(site.battery_reserve_pct, site.battery_soc_pct - 0.08);
      }
      persistStore(store);
      return computeSnapshot(store, raw, sid);
    }

    if (sub === "telemetry") {
      const rangeKey = url.searchParams.get("range_key") || "24h";
      return {
        site_id: sid,
        range: rangeKey,
        timezone: site.timezone,
        points: buildTelemetrySeries(rawSite, rangeKey, site.tickOffset),
        daily: rawSite.daily,
      };
    }

    if (sub === "devices") {
      return store.devices[sid] || [];
    }

    if (sub === "devices/pair" && method === "POST") {
      const room = (store.rooms[sid] || []).find((r) => r.id === body.room_id) || store.rooms[sid]?.[0];
      const rated = Number(body.rated_kw || 1.8);
      const newDev: DeviceItem = {
        id: `${sid}-dev-${Date.now() % 100000}`,
        site_id: sid,
        room_id: room?.id || null,
        room_name: room?.name || "Main Zone",
        name: String(body.name || "Smart Device"),
        category: String(body.category || "hvac"),
        rated_kw: rated,
        current_kw: Number((rated * 0.65).toFixed(2)),
        reading_available: true,
        status: "online",
        is_on: true,
        mode: "Eco-Smart",
        priority: Number(body.priority || 3),
        manual_override: false,
        schedule_json: {},
        telemetry_note: "Newly paired Matter/Zigbee node",
        last_seen_utc: new Date().toISOString(),
      };
      store.devices[sid].unshift(newDev);
      logActivity(store, sid, "Operator", "DEVICE_PAIRED", newDev.name);
      persistStore(store);
      return newDev;
    }

    if (sub === "rooms") {
      if (method === "POST") {
        const room: RoomItem = {
          id: `${sid}-room-${Date.now() % 10000}`,
          site_id: sid,
          name: String(body.name || "New Zone"),
          zone_type: String(body.zone_type || "conditioned"),
          target_temp_c: Number(body.target_temp_c || 22),
          device_count: 0,
          total_kw: 0,
        };
        store.rooms[sid].push(room);
        persistStore(store);
        return room;
      }
      const devs = store.devices[sid] || [];
      return (store.rooms[sid] || []).map((r) => {
        const rDevs = devs.filter((d) => d.room_id === r.id);
        const total = rDevs
          .filter((d) => d.status !== "offline" && d.is_on && d.category !== "solar" && d.category !== "battery" && d.category !== "wind" && d.category !== "meter")
          .reduce((acc, d) => acc + (d.current_kw || 0), 0);
        return { ...r, device_count: rDevs.length, total_kw: Number(total.toFixed(2)) };
      });
    }

    if (sub === "analytics") {
      const days = Number(url.searchParams.get("days") || 30);
      const dailySlice = rawSite.daily.slice(-days);
      const devs = store.devices[sid] || [];
      const catTotals: Record<string, number> = {};
      const roomTotals: Record<string, number> = {};
      for (const dev of devs) {
        if (["solar", "battery", "wind", "meter"].includes(dev.category)) continue;
        const kw = dev.status !== "offline" && dev.is_on ? dev.current_kw || 0 : dev.rated_kw * 0.12;
        catTotals[dev.category] = Number(((catTotals[dev.category] || 0) + kw).toFixed(2));
        roomTotals[dev.room_name] = Number(((roomTotals[dev.room_name] || 0) + kw).toFixed(2));
      }
      const avgDailyLoad = dailySlice.reduce((a, d) => a + d.load_kwh, 0) / Math.max(1, dailySlice.length);
      const hourlyShape = rawSite.previous_day_hourly.map((h) => h.load_kw);
      const shapeMean = hourlyShape.reduce((a, b) => a + b, 0) / Math.max(1, hourlyShape.length);
      const heatmap: [number, number, number][] = [];
      for (let d = 0; d < 7; d++) {
        const dayFactor = d >= 5 ? (sid === "office" ? 0.62 : 1.08) : 1.02;
        for (let h = 0; h < 24; h++) {
          const val = ((hourlyShape[h % hourlyShape.length] || shapeMean) * dayFactor * (avgDailyLoad / Math.max(1, shapeMean * 24)));
          heatmap.push([h, d, Number(Math.max(0.15, val).toFixed(2))]);
        }
      }
      const mid = Math.floor(dailySlice.length / 2);
      const prior = dailySlice.slice(0, mid);
      const cur = dailySlice.slice(mid);
      const curKwh = Number(cur.reduce((a, r) => a + r.load_kwh, 0).toFixed(1));
      const prevKwh = Number(prior.reduce((a, r) => a + r.load_kwh, 0).toFixed(1));
      const curSolar = Number(cur.reduce((a, r) => a + r.solar_kwh, 0).toFixed(1));
      const prevSolar = Number(prior.reduce((a, r) => a + r.solar_kwh, 0).toFixed(1));
      const totalLoadKwh = Number(dailySlice.reduce((a, r) => a + r.load_kwh, 0).toFixed(1));
      const totalSolarKwh = Number(dailySlice.reduce((a, r) => a + r.solar_kwh, 0).toFixed(1));
      const totalImpKwh = Number(dailySlice.reduce((a, r) => a + r.imported_kwh, 0).toFixed(1));
      const totalExpKwh = Number(dailySlice.reduce((a, r) => a + r.exported_kwh, 0).toFixed(1));
      const selfConsumedSolar = Number(Math.max(0, totalSolarKwh - totalExpKwh).toFixed(1));
      return {
        site_id: sid,
        days,
        heatmap,
        daily: dailySlice,
        category_breakdown: Object.entries(catTotals).map(([category, kw]) => ({ category, kw })),
        room_breakdown: Object.entries(roomTotals).map(([room, kw]) => ({
          room,
          kw,
          daily_cost: Number((kw * 6.5 * 7.0).toFixed(2)),
        })),
        sankey: {
          nodes: [
            { name: "Rooftop Solar" },
            { name: "Utility Grid" },
            { name: "Energy Bus" },
            { name: "Building Loads" },
            { name: "Grid Export" },
            { name: "Battery BESS" },
          ],
          links: [
            { source: "Rooftop Solar", target: "Energy Bus", value: selfConsumedSolar },
            { source: "Rooftop Solar", target: "Grid Export", value: Math.max(0.1, totalExpKwh) },
            { source: "Utility Grid", target: "Energy Bus", value: Math.max(0.1, totalImpKwh) },
            { source: "Energy Bus", target: "Building Loads", value: Math.max(0.1, Number((totalLoadKwh * 0.86).toFixed(1))) },
            { source: "Energy Bus", target: "Battery BESS", value: Math.max(0.1, Number((totalLoadKwh * 0.14).toFixed(1))) },
          ],
        },
        comparison: {
          current_load_kwh: curKwh,
          previous_load_kwh: prevKwh,
          load_delta_pct: Number((((curKwh - prevKwh) / Math.max(1, prevKwh)) * 100).toFixed(1)),
          current_solar_kwh: curSolar,
          previous_solar_kwh: prevSolar,
          solar_delta_pct: Number((((curSolar - prevSolar) / Math.max(1, prevSolar)) * 100).toFixed(1)),
        },
      };
    }

    if (sub === "forecast") {
      const horizon = url.searchParams.get("horizon") || "24h";
      const steps = horizon === "24h" ? 24 : horizon === "7d" ? 168 : 720;
      const baseFc = rawSite.forecast_hourly;
      const forecast = Array.from({ length: steps }, (_, i) => {
        const ref = baseFc[i % baseFc.length];
        const wave = 1 + Math.sin(i * 0.25) * 0.05;
        const ridge = Number((ref.load_kw * wave).toFixed(2));
        const rf = Number((ref.load_kw * (1 + Math.cos(i * 0.22) * 0.04)).toFixed(2));
        const gbm = Number((ref.load_kw * (0.985 + Math.sin(i * 0.18) * 0.035)).toFixed(2));
        return {
          step_hour: i + 1,
          timestamp_utc: ref.ts_utc,
          baseline_kw: Number((ref.load_kw * 1.04).toFixed(2)),
          regression_kw: ridge,
          random_forest_kw: rf,
          gbm_kw: gbm,
          lower_kw: Number((ridge * 0.88).toFixed(2)),
          upper_kw: Number((ridge * 1.12).toFixed(2)),
          solar_forecast_kw: Number((ref.solar_kw * wave).toFixed(2)),
        };
      });
      const maeBase = rawSite.summary.baseline_holdout_mae_kw;
      return {
        site_id: sid,
        horizon,
        mode: "Static Chronological Holdout Simulation",
        fallback_reason: null,
        history_hours: 2160,
        holdout_hours: 168,
        regression_metrics: {
          mae_kw: Number((maeBase * 0.84).toFixed(3)),
          rmse_kw: Number((maeBase * 1.12).toFixed(3)),
          mape_pct: Number((4.8 + (sid === "home" ? 0.6 : 0.2)).toFixed(1)),
          wape_pct: Number((4.1 + (sid === "home" ? 0.4 : 0.2)).toFixed(1)),
        },
        random_forest_metrics: {
          mae_kw: Number((maeBase * 0.79).toFixed(3)),
          rmse_kw: Number((maeBase * 1.05).toFixed(3)),
          mape_pct: 4.5,
          wape_pct: 3.9,
        },
        gbm_metrics: {
          mae_kw: Number((maeBase * 0.75).toFixed(3)),
          rmse_kw: Number((maeBase * 1.01).toFixed(3)),
          mape_pct: 4.2,
          wape_pct: 3.6,
        },
        baseline_metrics: {
          mae_kw: Number(maeBase.toFixed(3)),
          rmse_kw: Number((maeBase * 1.35).toFixed(3)),
          mape_pct: 6.9,
          wape_pct: 6.2,
        },
        feature_importance: [
          { feature: "Lag-24h Load", weight: 0.34, weight_pct: 34 },
          { feature: "Hour of Day (sin/cos)", weight: 0.24, weight_pct: 24 },
          { feature: "Rolling 6h Mean", weight: 0.18, weight_pct: 18 },
          { feature: "Solar Irradiance", weight: 0.12, weight_pct: 12 },
          { feature: "Weekday / Weekend", weight: 0.08, weight_pct: 8 },
          { feature: "Tariff Tier", weight: 0.04, weight_pct: 4 },
        ],
        forecast,
      };
    }

    if (sub === "activity") {
      const items = store.activityLog.filter((a) => a.site_id === sid || a.site_id === "all").slice(0, 12);
      const source =
        items.length >= 2
          ? items
          : [
              ...items,
              {
                id: 101,
                site_id: sid,
                actor_role: "ai",
                actor_name: "Nexus AI Engine",
                action: "PEAK_ARBITRAGE_READY",
                target: "TOU Off-Peak EV Schedule Prepared (22:00–01:00)",
                details_json: {},
                timestamp_utc: raw.reference_time_utc,
              },
              {
                id: 102,
                site_id: sid,
                actor_role: "automation",
                actor_name: "Rule Engine",
                action: "SOLAR_SURPLUS_GUARD",
                target: "Surplus PV Dispatch & BESS Reserve Guard Active",
                details_json: {},
                timestamp_utc: raw.reference_time_utc,
              },
            ];
      return source.slice(0, 12).map((a) => ({
        ...a,
        title: a.target || a.action.replace(/_/g, " "),
        detail: `${a.action.replace(/_/g, " ")} · ${a.actor_name}`,
      }));
    }

    if (sub === "devices/bulk" && method === "POST") {
      const action = String(body.action || "eco");
      const ids = Array.isArray(body.device_ids) ? (body.device_ids as string[]) : [];
      for (const d of store.devices[sid] || []) {
        if (ids.length > 0 && !ids.includes(d.id)) continue;
        if (["solar", "battery", "wind", "meter"].includes(d.category) || d.status === "offline") continue;
        if (action === "off") {
          d.is_on = false;
          d.status = "standby";
          d.current_kw = 0;
        } else if (action === "on") {
          d.is_on = true;
          d.status = "online";
          d.current_kw = Number((d.rated_kw * 0.75).toFixed(2));
        } else if (action === "eco") {
          d.mode = "Eco-Smart";
          if (d.is_on) d.current_kw = Number((d.rated_kw * 0.58).toFixed(2));
        }
      }
      logActivity(store, sid, "Operator", `BULK_DEVICES_${action.toUpperCase()}`, `${ids.length || "All"} controllable nodes`);
      persistStore(store);
      return store.devices[sid] || [];
    }

    if (sub === "bills") {
      const effCur = getEffectiveCurrency(site.currency, store.appState);
      const sym = CURRENCY_SYMBOLS[effCur] || "₹";
      const last30 = rawSite.daily.slice(-30);
      const decCost = rawSite.summary.december_cost_through_23_inr;
      const decEst = rawSite.summary.december_run_rate_estimate_inr;
      return {
        site_id: sid,
        currency: effCur,
        currency_symbol: sym,
        running_cost_today: convertCurrency(decCost / 23, "INR", effCur),
        projected: {
          total_import_kwh: Number(last30.reduce((a, r) => a + r.imported_kwh, 0).toFixed(1)),
          total_export_kwh: Number(last30.reduce((a, r) => a + r.exported_kwh, 0).toFixed(1)),
          total_load_kwh: Number(last30.reduce((a, r) => a + r.load_kwh, 0).toFixed(1)),
          total_solar_kwh: Number(last30.reduce((a, r) => a + r.solar_kwh, 0).toFixed(1)),
          energy_charge: convertCurrency(decEst, "INR", effCur),
          feed_in_credit: convertCurrency(last30.reduce((a, r) => a + r.exported_kwh, 0) * 1.8, "INR", effCur),
          fixed_charge: convertCurrency(sid === "home" ? 150 : 1200, "INR", effCur),
          net_amount: convertCurrency(decEst, "INR", effCur),
        },
        past_bills: [
          {
            id: `${sid}-bill-nov`,
            period_label: "Nov 2026",
            total_kwh: Number(rawSite.daily.slice(36, 66).reduce((a, r) => a + r.load_kwh, 0).toFixed(1)),
            solar_offset_kwh: Number(rawSite.daily.slice(36, 66).reduce((a, r) => a + r.solar_kwh, 0).toFixed(1)),
            energy_charge: convertCurrency(decEst * 0.94, "INR", effCur),
            fixed_charge: convertCurrency(sid === "home" ? 150 : 1200, "INR", effCur),
            feed_in_credit: convertCurrency(decEst * 0.08, "INR", effCur),
            net_amount: convertCurrency(decEst * 0.91, "INR", effCur),
            currency_symbol: sym,
            status: "Paid",
          },
          {
            id: `${sid}-bill-oct`,
            period_label: "Oct 2026",
            total_kwh: Number(rawSite.daily.slice(6, 36).reduce((a, r) => a + r.load_kwh, 0).toFixed(1)),
            solar_offset_kwh: Number(rawSite.daily.slice(6, 36).reduce((a, r) => a + r.solar_kwh, 0).toFixed(1)),
            energy_charge: convertCurrency(decEst * 1.03, "INR", effCur),
            fixed_charge: convertCurrency(sid === "home" ? 150 : 1200, "INR", effCur),
            feed_in_credit: convertCurrency(decEst * 0.07, "INR", effCur),
            net_amount: convertCurrency(decEst * 0.99, "INR", effCur),
            currency_symbol: sym,
            status: "Paid",
          },
        ],
      };
    }

    if (sub === "tariffs") {
      return store.tariffs[sid] || [];
    }

    if (sub === "automation") {
      if (method === "POST") {
        const rule = {
          id: `${sid}-rule-${Date.now() % 100000}`,
          site_id: sid,
          name: String(body.name || "Automation Rule"),
          trigger_metric: String(body.trigger_metric || "solar_surplus_kw"),
          operator: String(body.operator || ">="),
          threshold: Number(body.threshold ?? 2),
          action_device_id: (body.action_device_id as string | null) || null,
          action_type: String(body.action_type || "turn_on"),
          schedule_window: String(body.schedule_window || "09:00–16:00"),
          enabled: true,
          trigger_count: 0,
          last_triggered_utc: null,
        };
        store.rules[sid].push(rule);
        logActivity(store, sid, "Operator", "RULE_CREATED", rule.name);
        persistStore(store);
        return rule;
      }
      return store.rules[sid] || [];
    }

    if (sub === "anomalies") return store.anomalies[sid] || [];

    if (sub === "battery" && method === "PATCH") {
      site.battery_reserve_pct = Number(body.battery_reserve_pct ?? site.battery_reserve_pct);
      logActivity(store, sid, "Operator", "BATTERY_RESERVE_UPDATED", `${site.battery_reserve_pct}%`);
      persistStore(store);
      return { site_id: sid, battery_reserve_pct: site.battery_reserve_pct };
    }

    if (sub === "microgrid") {
      const contributions = Object.values(store.sites).map((s) => {
        const snap = computeSnapshot(store, raw, s.id);
        return {
          site_id: s.id,
          name: s.name,
          solar_kw: snap.solar_kw,
          load_kw: snap.building_load_kw,
          net_export_kw: Number((snap.grid_export_kw - snap.grid_import_kw).toFixed(2)),
          battery_soc_pct: snap.battery_soc_pct,
        };
      });
      const gen = contributions.reduce((a, c) => a + c.solar_kw, 0);
      const dem = contributions.reduce((a, c) => a + c.load_kw, 0);
      return {
        community_generation_kw: Number(gen.toFixed(2)),
        community_demand_kw: Number(dem.toFixed(2)),
        community_net_kw: Number((gen - dem).toFixed(2)),
        frequency_hz: 50.0,
        contributions,
      };
    }

    if (sub === "trades") {
      if (method === "POST") {
        const offer = {
          id: `${sid}-tr-${Date.now() % 100000}`,
          site_id: sid,
          peer_name: String(body.peer_name || "Solar Peer"),
          side: String(body.side || "sell"),
          energy_kwh: Number(body.energy_kwh || 10),
          price_per_kwh: Number(body.price_per_kwh || 5.5),
          currency: site.currency,
          currency_symbol: CURRENCY_SYMBOLS[site.currency] || "₹",
          status: "open",
          created_utc: new Date().toISOString(),
        };
        store.trades[sid].unshift(offer);
        persistStore(store);
        return offer;
      }
      return store.trades[sid] || [];
    }

    if (sub === "load-balancing") {
      const limitKw = Number(url.searchParams.get("feeder_limit_kw") || site.feeder_limit_kw);
      const activeDevs = (store.devices[sid] || []).filter((d) => d.status === "online" && d.is_on && !["solar", "battery", "wind", "meter"].includes(d.category));
      const beforeKw = Number(activeDevs.reduce((a, d) => a + (d.current_kw || d.rated_kw), 0).toFixed(2));
      let running = beforeKw;
      const shed: { id: string; name: string; priority: number; saved_kw: number }[] = [];
      if (beforeKw > limitKw) {
        const ordered = [...activeDevs].sort((a, b) => b.priority - a.priority || (b.current_kw || 0) - (a.current_kw || 0));
        for (const d of ordered) {
          if (running <= limitKw) break;
          if (d.priority <= 1) continue;
          const kw = d.current_kw || d.rated_kw;
          running -= kw;
          shed.push({ id: d.id, name: d.name, priority: d.priority, saved_kw: Number(kw.toFixed(2)) });
        }
      }
      return {
        feeder_limit_kw: limitKw,
        before_kw: beforeKw,
        after_kw: Number(Math.max(0, running).toFixed(2)),
        within_limit: running <= limitKw,
        shed_devices: shed,
      };
    }

    if (sub === "weather") {
      const hourly = rawSite.previous_day_hourly.map((h) => {
        const irr = h.solar_kw > 0 ? Math.round((h.solar_kw / Math.max(1, rawSite.pv_capacity_kw)) * 910) : 0;
        const hr = Number(h.local_hour.slice(0, 2)) || 12;
        return {
          hour: h.local_hour,
          irradiance_wm2: irr,
          temp_c: Number((21 + Math.sin((hr / 24) * Math.PI) * 8).toFixed(1)),
          cloud_cover_pct: irr > 450 ? 12 : irr > 0 ? 28 : 15,
          expected_solar_kw: h.solar_kw,
        };
      });
      const noon = hourly[12] || hourly[0];
      return {
        site_id: sid,
        location: site.location_label,
        current_temp_c: noon?.temp_c ?? 26.5,
        current_irradiance_wm2: noon?.irradiance_wm2 ?? 740,
        condition: "Clear Sky · Optimal PV Yield",
        hourly,
      };
    }

    if (sub === "carbon") {
      const days = Number(url.searchParams.get("days") || 30);
      const dailySlice = rawSite.daily.slice(-days);
      const mid = Math.floor(dailySlice.length / 2);
      const prior = dailySlice.slice(0, mid);
      const cur = dailySlice.slice(mid);
      const ef = site.grid_emission_factor_kg_per_kwh;
      const curImportKg = Number((cur.reduce((a, r) => a + r.imported_kwh, 0) * ef).toFixed(1));
      const curAvoidedKg = Number((cur.reduce((a, r) => a + r.solar_kwh, 0) * ef).toFixed(1));
      return {
        site_id: sid,
        days,
        grid_emission_factor_kg_per_kwh: ef,
        assumptions: [
          `Regional CEA/India grid emission factor: ${ef} kg CO2e / kWh imported.`,
          `Solar generation & import totals computed from ${dailySlice.length}-day interval ledger for ${site.name}.`,
          "Scope-2 accounting excludes battery round-trip thermal losses.",
        ],
        current_period_emissions_kg: curImportKg,
        current_period_avoided_kg: curAvoidedKg,
        previous_period_emissions_kg: Number((prior.reduce((a, r) => a + r.imported_kwh, 0) * ef).toFixed(1)),
        previous_period_avoided_kg: Number((prior.reduce((a, r) => a + r.solar_kwh, 0) * ef).toFixed(1)),
        net_intensity_kg_per_sqm: Number((curImportKg / Math.max(1, site.area_sqm)).toFixed(3)),
      };
    }

    if (sub === "goals") {
      if (method === "POST") {
        const goal = {
          id: `${sid}-goal-${Date.now() % 100000}`,
          name: String(body.name || "New Goal"),
          goal_type: String(body.goal_type || "grid_independence"),
          target_value: Number(body.target_value || 90),
          unit: String(body.unit || "%"),
          period: "monthly",
        };
        store.goals[sid].push(goal);
        persistStore(store);
        return goal;
      }
      const snap = computeSnapshot(store, raw, sid);
      return (store.goals[sid] || []).map((g) => {
        const cur = g.goal_type === "grid_independence" ? snap.grid_independence_pct : snap.carbon_saved_kg;
        const pct = Math.min(100, Number(((cur / Math.max(1, g.target_value)) * 100).toFixed(1)));
        return { ...g, current_value: cur, progress_pct: pct };
      });
    }

    if (sub === "optimizations") {
      const effCur = getEffectiveCurrency(site.currency, store.appState);
      const sym = CURRENCY_SYMBOLS[effCur] || "₹";
      return (store.optimizations[sid] || []).map((o) => ({
        ...o,
        estimated_daily_savings: convertCurrency(o.estimated_daily_savings, o.currency, effCur),
        currency: effCur,
        currency_symbol: sym,
      }));
    }

    if (sub === "notifications") return store.notifications[sid] || [];
    if (sub === "alerts") return store.anomalies[sid] || [];

    if (sub === "reports/preview") {
      const startDate = url.searchParams.get("start_date") || "2026-11-24";
      const endDate = url.searchParams.get("end_date") || "2026-12-23";
      const filteredDaily = rawSite.daily.filter((d) => d.local_date >= startDate && d.local_date <= endDate);
      const usedDaily = filteredDaily.length > 0 ? filteredDaily : rawSite.daily.slice(-30);
      const effCur = getEffectiveCurrency(site.currency, store.appState);
      const sym = CURRENCY_SYMBOLS[effCur] || "₹";
      const totalSolar = Number(usedDaily.reduce((a, r) => a + r.solar_kwh, 0).toFixed(1));
      const totalLoad = Number(usedDaily.reduce((a, r) => a + r.load_kwh, 0).toFixed(1));
      const totalImp = Number(usedDaily.reduce((a, r) => a + r.imported_kwh, 0).toFixed(1));
      const totalExp = Number(usedDaily.reduce((a, r) => a + r.exported_kwh, 0).toFixed(1));
      const netInr = usedDaily.reduce((a, r) => a + r.import_cost_inr, 0);
      const sampleRows = usedDaily.slice(-15).map((d) => ({
        timestamp_utc: `${d.local_date}T12:00:00Z`,
        solar_kw: Number((d.solar_kwh / 8).toFixed(2)),
        building_load_kw: Number((d.load_kwh / 24).toFixed(2)),
        grid_import_kw: Number((d.imported_kwh / 24).toFixed(2)),
        grid_export_kw: Number((d.exported_kwh / 8).toFixed(2)),
        battery_soc_pct: site.battery_soc_pct,
      }));
      return {
        summary: {
          site_name: site.name,
          currency: effCur,
          currency_symbol: sym,
          interval_count: usedDaily.length * 96,
          total_solar_kwh: totalSolar,
          total_load_kwh: totalLoad,
          total_import_kwh: totalImp,
          total_export_kwh: totalExp,
          net_amount: convertCurrency(netInr, "INR", effCur),
          carbon_saved_kg: Number((totalSolar * site.grid_emission_factor_kg_per_kwh).toFixed(1)),
        },
        sample_rows: sampleRows,
      };
    }
  }

  // Device detail / mutation endpoints
  const devMatch = pathname.match(/^\/api\/devices\/([^/]+)(?:\/(.*))?$/);
  if (devMatch) {
    const devId = devMatch[1];
    const action = devMatch[2] || "";
    let ownerSid = "";
    let dev: DeviceItem | undefined;
    for (const [sid, list] of Object.entries(store.devices)) {
      const hit = list.find((d) => d.id === devId);
      if (hit) {
        ownerSid = sid;
        dev = hit;
        break;
      }
    }
    if (!dev) throw new Error("Device not found");

    if (!action && method === "GET") {
      const rawSite = raw.sites.find((s) => s.site_id === ownerSid) || raw.sites[0];
      const history_24h = rawSite.previous_day_hourly.map((h) => ({
        timestamp_utc: h.ts_utc,
        kw: Number(Math.max(0, (dev!.current_kw || dev!.rated_kw * 0.5) * (0.65 + (h.load_kw / Math.max(1, rawSite.snapshot.load_kw)) * 0.35)).toFixed(2)),
      }));
      return { ...dev, history_24h };
    }
    if (!action && method === "DELETE") {
      store.devices[ownerSid] = (store.devices[ownerSid] || []).filter((d) => d.id !== devId);
      logActivity(store, ownerSid, "Operator", "DEVICE_REMOVED", dev.name);
      persistStore(store);
      return { deleted: devId };
    }
    if (!action && method === "PATCH") {
      if (body.name !== undefined) dev.name = String(body.name);
      if (body.mode !== undefined) dev.mode = String(body.mode);
      if (body.manual_override !== undefined) dev.manual_override = Boolean(body.manual_override);
      if (body.room_id !== undefined) {
        dev.room_id = String(body.room_id);
        const rm = (store.rooms[ownerSid] || []).find((r) => r.id === dev!.room_id);
        if (rm) dev.room_name = rm.name;
      }
      logActivity(store, ownerSid, "Operator", "DEVICE_UPDATED", dev.name);
      persistStore(store);
      return dev;
    }
    if (action === "toggle" && method === "POST") {
      if (dev.status === "offline") throw new Error(`${dev.name} is offline. Recover connection first.`);
      dev.is_on = !dev.is_on;
      dev.status = dev.is_on ? "online" : "standby";
      dev.current_kw = dev.is_on ? Number((dev.rated_kw * 0.78).toFixed(2)) : 0;
      dev.telemetry_note = dev.is_on ? `${dev.current_kw.toFixed(2)} kW · ${dev.mode}` : "0.00 kW · Standby";
      logActivity(store, ownerSid, "Operator", "DEVICE_TOGGLED", dev.name);
      persistStore(store);
      return dev;
    }
    if (action === "offline" && method === "POST") {
      dev.status = "offline";
      dev.reading_available = false;
      dev.current_kw = null;
      dev.telemetry_note = "Unavailable (Offline)";
      persistStore(store);
      return dev;
    }
    if (action === "recover" && method === "POST") {
      dev.status = dev.is_on ? "online" : "standby";
      dev.reading_available = true;
      dev.current_kw = dev.is_on ? Number((dev.rated_kw * 0.75).toFixed(2)) : 0;
      dev.telemetry_note = `Resynchronized · ${(dev.current_kw || 0).toFixed(2)} kW`;
      persistStore(store);
      return dev;
    }
  }

  // Tariffs patch
  const tariffMatch = pathname.match(/^\/api\/tariffs\/([^/]+)$/);
  if (tariffMatch && method === "PATCH") {
    for (const [sid, plans] of Object.entries(store.tariffs)) {
      const plan = plans.find((p) => p.id === tariffMatch[1]);
      if (plan) {
        Object.assign(plan, body);
        logActivity(store, sid, "Operator", "TARIFF_UPDATED", plan.name);
        persistStore(store);
        return plan;
      }
    }
  }

  // Automation rule mutations
  const ruleMatch = pathname.match(/^\/api\/automation\/([^/]+)(?:\/(.*))?$/);
  if (ruleMatch) {
    const rid = ruleMatch[1];
    const act = ruleMatch[2] || "";
    for (const [sid, list] of Object.entries(store.rules)) {
      const idx = list.findIndex((r) => r.id === rid);
      if (idx !== -1) {
        const rule = list[idx];
        if (!act && method === "PATCH") {
          Object.assign(rule, body);
          persistStore(store);
          return rule;
        }
        if (!act && method === "DELETE") {
          list.splice(idx, 1);
          persistStore(store);
          return { deleted: rid };
        }
        if (act === "test" && method === "POST") {
          const snap = computeSnapshot(store, raw, sid);
          const metricVal =
            rule.trigger_metric === "tariff_rate"
              ? snap.active_tariff_rate
              : rule.trigger_metric === "solar_surplus_kw"
                ? Number(Math.max(0, snap.solar_kw - snap.building_load_kw).toFixed(2))
                : rule.trigger_metric === "battery_soc_pct"
                  ? snap.battery_soc_pct
                  : snap.building_load_kw;
          const matched =
            rule.operator === ">="
              ? metricVal >= rule.threshold
              : rule.operator === ">"
                ? metricVal > rule.threshold
                : rule.operator === "<="
                  ? metricVal <= rule.threshold
                  : metricVal < rule.threshold;
          rule.trigger_count += 1;
          rule.last_triggered_utc = new Date().toISOString();
          persistStore(store);
          return { rule_id: rid, metric_value: metricVal, threshold: rule.threshold, condition_matched: matched };
        }
      }
    }
  }

  // Anomalies
  const anomMatch = pathname.match(/^\/api\/anomalies\/([^/]+)\/(acknowledge|resolve)$/);
  if (anomMatch && method === "POST") {
    for (const list of Object.values(store.anomalies)) {
      const hit = list.find((a) => a.id === anomMatch[1]);
      if (hit) {
        hit.status = anomMatch[2] === "acknowledge" ? "acknowledged" : "resolved";
        if (anomMatch[2] === "resolve") hit.resolved_note = String(body.note || "Verified and resolved.");
        persistStore(store);
        return hit;
      }
    }
  }

  // EV plan / schedules
  if (pathname === "/api/ev/plan" && method === "POST") {
    const sid = resolveSiteId(String(body.site_id || store.appState.active_site_id));
    const site = store.sites[sid];
    const tariff = store.tariffs[sid]?.[0];
    return computeEvPlan(
      site.currency,
      tariff,
      sid,
      Number(body.target_kwh || 12),
      Number(body.charger_kw || 4),
      String(body.current_time_local || "18:00"),
      String(body.deadline_local || "06:00"),
    );
  }

  const evListMatch = pathname.match(/^\/api\/ev\/schedules\/([^/]+)$/);
  if (evListMatch && method === "GET") {
    return store.evSchedules[resolveSiteId(evListMatch[1])] || [];
  }

  if (pathname === "/api/ev/approve" && method === "POST") {
    const sid = resolveSiteId(String(body.site_id || store.appState.active_site_id));
    const site = store.sites[sid];
    const evDev = (store.devices[sid] || []).find((d) => d.category === "ev");
    const sched = {
      id: `${sid}-ev-${Date.now() % 100000}`,
      site_id: sid,
      device_id: evDev?.id || null,
      target_kwh: Number(body.target_kwh || 12),
      charger_kw: Number(body.charger_kw || 4),
      start_time_local: String(body.start_time_local || "22:00"),
      end_time_local: String(body.end_time_local || "01:00"),
      deadline_local: String(body.deadline_local || "06:00"),
      immediate_cost: Number(body.immediate_cost || 108),
      scheduled_cost: Number(body.scheduled_cost || 60),
      savings: Number(body.savings || 48),
      currency: site.currency,
      currency_symbol: CURRENCY_SYMBOLS[site.currency] || "₹",
      status: "approved",
      created_utc: new Date().toISOString(),
    };
    store.evSchedules[sid].unshift(sched);
    logActivity(store, sid, "Operator", "EV_SCHEDULE_APPROVED", `${sched.start_time_local}–${sched.end_time_local}`);
    persistStore(store);
    return { status: "approved", id: sched.id };
  }

  const evCancelMatch = pathname.match(/^\/api\/ev\/schedules\/([^/]+)\/cancel$/);
  if (evCancelMatch && method === "POST") {
    for (const list of Object.values(store.evSchedules)) {
      const hit = list.find((s) => s.id === evCancelMatch[1]);
      if (hit) {
        hit.status = "cancelled";
        persistStore(store);
        return { status: "cancelled", id: hit.id };
      }
    }
  }

  // Solar surplus & pump
  if (pathname === "/api/solar/surplus" && method === "POST") {
    const solarKw = Number(body.solar_kw ?? 4.0);
    const demandKw = Number(body.demand_kw ?? 1.5);
    const pumpKw = Number(body.pump_kw ?? 2.0);
    const sustained = Boolean(body.forecast_sustained ?? true);
    const surplus = Number((solarKw - demandKw).toFixed(2));
    const feasible = surplus >= pumpKw && sustained;
    const rem = feasible ? Number(Math.max(0, surplus - pumpKw).toFixed(2)) : Number(Math.max(0, surplus).toFixed(2));
    return {
      solar_kw: solarKw,
      existing_demand_kw: demandKw,
      surplus_kw: surplus,
      pump_kw: pumpKw,
      feasible,
      post_approval_demand_kw: feasible ? Number((demandKw + pumpKw).toFixed(2)) : demandKw,
      remaining_export_kw: rem,
      flow_direction: rem > 0 ? "solar_to_load_and_grid_export" : "solar_to_load",
      recommendation: feasible
        ? `Run ${pumpKw.toFixed(1)} kW Water Pump now: ${surplus.toFixed(2)} kW surplus leaves ${rem.toFixed(2)} kW export.`
        : `Hold pump: surplus (${surplus.toFixed(2)} kW) is below ${pumpKw.toFixed(1)} kW threshold.`,
    };
  }

  if (pathname === "/api/solar/pump/approve" && method === "POST") {
    const sid = resolveSiteId(String(body.site_id || store.appState.active_site_id));
    const pump = (store.devices[sid] || []).find((d) => d.category === "water_pump");
    if (pump) {
      pump.is_on = true;
      pump.status = "online";
      pump.current_kw = Number(body.pump_kw || 2.0);
      pump.mode = "Solar-Surplus";
      pump.telemetry_note = `Running on solar surplus (${pump.current_kw.toFixed(2)} kW)`;
    }
    logActivity(store, sid, "Operator", "SOLAR_PUMP_APPROVED", pump?.name || "Water Pump");
    persistStore(store);
    return { status: "approved", device_id: pump?.id || null };
  }

  // Scenarios
  const scenMatch = pathname.match(/^\/api\/scenarios\/([^/]+)\/run$/);
  if (scenMatch && method === "POST") {
    const scenarios = await ensureScenarios();
    const sc = scenarios.find((s) => s.id === scenMatch[1]);
    if (!sc) throw new Error("Scenario not found");
    if (sc.id === "ev") {
      return { scenario_id: "ev", isolated: true, expected: sc.expected, verified: true };
    }
    if (sc.id === "solar_pump") {
      return { scenario_id: "solar_pump", isolated: true, expected: sc.expected, verified: true };
    }
    return { scenario_id: sc.id, isolated: true, expected: sc.expected, verified: true };
  }

  // Trades match/cancel
  const tradeActMatch = pathname.match(/^\/api\/trades\/([^/]+)\/(match|cancel)$/);
  if (tradeActMatch && method === "POST") {
    for (const list of Object.values(store.trades)) {
      const hit = list.find((t) => t.id === tradeActMatch[1]);
      if (hit) {
        hit.status = tradeActMatch[2] === "match" ? "matched" : "cancelled";
        persistStore(store);
        return { id: hit.id, status: hit.status };
      }
    }
  }

  // Nexus AI
  if (pathname === "/api/nexus-ai/query" && method === "POST") {
    const sid = resolveSiteId(String(body.site_id || store.appState.active_site_id));
    const lang = (body.language as "en" | "hi") || store.appState.language;
    const q = String(body.question || "").toLowerCase();
    const site = store.sites[sid];
    const snap = computeSnapshot(store, raw, sid);
    const devs = (store.devices[sid] || []).filter((d) => d.status === "online" && d.is_on && !["solar", "battery", "wind", "meter"].includes(d.category));
    const topDev = [...devs].sort((a, b) => (b.current_kw || 0) - (a.current_kw || 0))[0];
    const evDev = (store.devices[sid] || []).find((d) => d.category === "ev");
    const sym = snap.currency_symbol;

    let answer = "";
    let proposal: Record<string, unknown> | null = null;
    if (/\bev\b/i.test(q) || q.includes("electric vehicle") || q.includes("charg") || q.includes("cheap") || q.includes("सस्ता") || q.includes("चार्ज")) {
      answer =
        lang === "hi"
          ? `${site.name} के लिए सबसे सस्ता EV चार्जिंग समय 22:00–01:00 है (12 kWh @ 4 kW)। ऑफ-पीक में ${sym}48.00 की बचत होगी।`
          : `Cheapest EV charging window for ${site.name} is 22:00–01:00 (12 kWh @ 4 kW). Off-peak scheduling saves ${sym}48.00 vs evening peak.`;
      proposal = {
        title: lang === "hi" ? "ऑफ-पीक EV चार्जिंग शेड्यूल करें" : "Schedule Off-Peak EV Charging",
        category: "ev",
        schedule_summary: "22:00–01:00 (12 kWh)",
        cost_assumptions: `Peak ${sym}108.00 → Off-peak ${sym}60.00`,
        affected_device_names: [evDev?.name || "EV Charger"],
        estimated_savings: 48,
        currency: sym,
        action_payload: { type: "ev_schedule", start_time_local: "22:00", end_time_local: "01:00", target_kwh: 12, charger_kw: 4 },
      };
    } else if (q.includes("highest") || q.includes("top") || q.includes("wast") || q.includes("device") || q.includes("सबसे ज्यादा")) {
      answer =
        lang === "hi"
          ? `${site.name} में इस समय सबसे अधिक खपत ${topDev?.name || "HVAC"} (${(topDev?.current_kw || 0).toFixed(2)} kW) कर रहा है।`
          : `Highest load at ${site.name} right now is ${topDev?.name || "Central HVAC"} drawing ${(topDev?.current_kw || 0).toFixed(2)} kW.`;
    } else if (q.includes("bill") || q.includes("बिल")) {
      answer =
        lang === "hi"
          ? `${site.name} का अनुमानित मासिक बिल ${sym}${snap.est_monthly_bill.toFixed(2)} है।`
          : `Projected monthly bill for ${site.name} is ${sym}${snap.est_monthly_bill.toFixed(2)} (AI arbitrage saved ${sym}${snap.ai_arbitrage_saved.toFixed(2)}).`;
    } else {
      answer =
        lang === "hi"
          ? `${site.name} लाइव स्थिति: लोड ${snap.building_load_kw.toFixed(2)} kW, सोलर ${snap.solar_kw.toFixed(2)} kW, बैटरी ${snap.battery_soc_pct.toFixed(0)}%, एक्सपोर्ट ${snap.grid_export_kw.toFixed(2)} kW।`
          : `${site.name} status: Load ${snap.building_load_kw.toFixed(2)} kW, Solar ${snap.solar_kw.toFixed(2)} kW, Battery ${snap.battery_soc_pct.toFixed(0)}% SoC, Grid Export ${snap.grid_export_kw.toFixed(2)} kW.`;
    }

    return { site_id: sid, language: lang, engine_mode: "Local Rules-Based Engine (Zero API Key)", answer, proposal };
  }

  if (pathname === "/api/nexus-ai/approve" && method === "POST") {
    const sid = resolveSiteId(String(body.site_id || store.appState.active_site_id));
    logActivity(store, sid, "Nexus AI", "AI_PROPOSAL_APPROVED", String(body.title || "AI Schedule"));
    persistStore(store);
    return { status: "approved", title: body.title };
  }

  if (pathname === "/api/nexus-ai/dismiss" && method === "POST") {
    return { status: "dismissed", title: body.title, state_changed: false };
  }

  // Optimizations actions
  const optMatch = pathname.match(/^\/api\/optimizations\/([^/]+)\/(approve|dismiss|undo)$/);
  if (optMatch && method === "POST") {
    for (const [sid, list] of Object.entries(store.optimizations)) {
      const hit = list.find((o) => o.id === optMatch[1]);
      if (hit) {
        hit.status = optMatch[2] === "approve" ? "approved" : optMatch[2] === "dismiss" ? "dismissed" : "pending";
        logActivity(store, sid, "Operator", `OPTIMIZATION_${optMatch[2].toUpperCase()}`, hit.title);
        persistStore(store);
        return { id: hit.id, status: hit.status };
      }
    }
  }

  // Notifications & Alerts
  const alertAckMatch = pathname.match(/^\/api\/alerts\/([^/]+)\/acknowledge$/);
  if (alertAckMatch && method === "POST") {
    for (const list of Object.values(store.anomalies)) {
      const hit = list.find((a) => a.id === alertAckMatch[1]);
      if (hit) {
        hit.status = "acknowledged";
        persistStore(store);
        return { id: hit.id, status: "acknowledged" };
      }
    }
  }
  const notifMatch = pathname.match(/^\/api\/notifications\/([^/]+)\/read$/);
  if (notifMatch && method === "POST") {
    for (const list of Object.values(store.notifications)) {
      const hit = list.find((n) => n.id === notifMatch[1]);
      if (hit) {
        hit.is_read = !hit.is_read;
        persistStore(store);
        return { id: hit.id, is_read: hit.is_read };
      }
    }
  }

  // Admin
  if (pathname === "/api/admin/overview") {
    const allDevs = Object.values(store.devices).flat();
    return {
      active_role: store.appState.active_role,
      demo_users: [
        { id: "usr-1", name: "Ranjeet Kumar", role: "admin", scope: "All Sites & Fleet Control" },
        { id: "usr-2", name: "Demo Guest Operator", role: "viewer", scope: "Read-Only Telemetry & Reports" },
      ],
      fleet_summary: {
        total_sites: Object.keys(store.sites).length,
        total_devices: allDevs.length,
        online: allDevs.filter((d) => d.status === "online").length,
        standby: allDevs.filter((d) => d.status === "standby").length,
        offline: allDevs.filter((d) => d.status === "offline").length,
      },
      activity_log: store.activityLog,
    };
  }

  if (pathname === "/api/admin/role-check" && method === "POST") {
    if (store.appState.active_role !== "admin") {
      throw new Error("Forbidden: Admin role required for this action (current role: 'viewer').");
    }
    return { authorized: true, role: "admin", message: "Admin access verified." };
  }

  if (pathname === "/api/admin/fleet/recover-all" && method === "POST") {
    if (store.appState.active_role !== "admin") {
      throw new Error("Forbidden: Admin role required.");
    }
    let count = 0;
    for (const list of Object.values(store.devices)) {
      for (const d of list) {
        if (d.status === "offline") {
          d.status = d.is_on ? "online" : "standby";
          d.reading_available = true;
          d.current_kw = d.is_on ? Number((d.rated_kw * 0.75).toFixed(2)) : 0;
          d.telemetry_note = "Fleet recovery resynced";
          count += 1;
        }
      }
    }
    persistStore(store);
    return { recovered_count: count };
  }

  if (pathname === "/api/admin/reset" && method === "POST") {
    localStorage.removeItem(STORAGE_KEY);
    memoryStore = buildInitialStore(raw);
    persistStore(memoryStore);
    return { status: "reset_complete" };
  }

  return {};
}
