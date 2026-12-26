export interface RouteMeta {
  index: string;
  path: string;
  label: string;
  icon: string;
  group: "primary" | "energy" | "operations" | "ai" | "account";
}

export const ALL_ROUTES: RouteMeta[] = [
  { index: "00", path: "/overview", label: "Overview", icon: "dashboard", group: "primary" },
  { index: "01", path: "/monitoring", label: "Live Monitoring", icon: "sensors", group: "primary" },
  { index: "02", path: "/analytics", label: "Energy Analytics", icon: "monitoring", group: "primary" },
  { index: "03", path: "/forecast", label: "AI Forecasting", icon: "auto_awesome", group: "primary" },
  { index: "06", path: "/devices", label: "Smart Devices", icon: "devices", group: "primary" },
  { index: "10", path: "/automation", label: "Automation", icon: "bolt", group: "primary" },
  { index: "12", path: "/solar", label: "Renewable Energy", icon: "solar_power", group: "primary" },
  { index: "15", path: "/digital-twin", label: "Digital Twin", icon: "view_in_ar", group: "primary" },
  { index: "22", path: "/carbon", label: "Carbon Insights", icon: "eco", group: "primary" },
  { index: "24", path: "/reports", label: "Reports", icon: "description", group: "primary" },
  { index: "30", path: "/settings", label: "Settings", icon: "settings", group: "primary" },

  { index: "04", path: "/bills", label: "Bills & Projection", icon: "payments", group: "energy" },
  { index: "05", path: "/tariffs", label: "Tariffs & Calculator", icon: "calculate", group: "energy" },
  { index: "13", path: "/battery", label: "Battery Storage", icon: "battery_charging_80", group: "energy" },
  { index: "14", path: "/ev", label: "EV Smart Charging", icon: "ev_station", group: "energy" },
  { index: "16", path: "/microgrid", label: "Community Microgrid", icon: "hub", group: "energy" },
  { index: "17", path: "/energy-trading", label: "Energy Trading", icon: "swap_horiz", group: "energy" },
  { index: "18", path: "/load-balancing", label: "Load Balancing", icon: "tune", group: "energy" },
  { index: "19", path: "/weather", label: "Weather & Irradiance", icon: "wb_sunny", group: "energy" },
  { index: "31", path: "/what-if", label: "What-If Simulator", icon: "science", group: "energy" },
  { index: "32", path: "/solar-roi", label: "Solar ROI Calculator", icon: "savings", group: "energy" },

  { index: "07", path: "/devices/add", label: "Pair Device", icon: "add_circle", group: "operations" },
  { index: "09", path: "/rooms", label: "Rooms & Zones", icon: "meeting_room", group: "operations" },
  { index: "11", path: "/anomalies", label: "Anomalies", icon: "warning", group: "operations" },
  { index: "25", path: "/notifications", label: "Notifications", icon: "notifications", group: "operations" },
  { index: "26", path: "/properties", label: "Properties & Sites", icon: "domain", group: "operations" },
  { index: "33", path: "/outage-simulator", label: "Outage Simulator", icon: "power_off", group: "operations" },
  { index: "34", path: "/event-replay", label: "3D Event Replay", icon: "history", group: "operations" },

  { index: "20", path: "/nexus-ai", label: "Nexus AI", icon: "smart_toy", group: "ai" },
  { index: "21", path: "/optimization", label: "Optimization Queue", icon: "trending_up", group: "ai" },
  { index: "23", path: "/goals", label: "Energy Goals", icon: "flag", group: "ai" },
  { index: "35", path: "/bill-analyzer", label: "Bill Analyzer & OCR", icon: "document_scanner", group: "ai" },

  { index: "27", path: "/admin", label: "Admin & Audit Log", icon: "admin_panel_settings", group: "account" },
  { index: "28", path: "/profile", label: "Profile & AI DP", icon: "person", group: "account" },
  { index: "36", path: "/badges", label: "Badges & Certs", icon: "workspace_premium", group: "primary" },
  { index: "29", path: "/subscription", label: "Subscription", icon: "card_membership", group: "account" },
];

export const DESKTOP_RAIL_PRIMARY = ALL_ROUTES.filter((r) => r.group === "primary");
