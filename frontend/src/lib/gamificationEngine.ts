export type BadgeCategory = "solar" | "streak" | "grid" | "carbon" | "ai";
export type BadgeRarity = "Common" | "Rare" | "Epic" | "Legendary";

export interface EcoBadge {
  id: string;
  index: number;
  title: string;
  description: string;
  category: BadgeCategory;
  rarity: BadgeRarity;
  xp: number;
  icon: string;
  color: string;
  target: number;
  unit: string;
  metricKey: "solar_kw" | "streak_days" | "independence_pct" | "carbon_kg" | "ai_actions";
}

export interface EvaluatedBadge extends EcoBadge {
  current: number;
  progressPct: number;
  unlocked: boolean;
}

export interface DailyStreakState {
  currentStreak: number;
  longestStreak: number;
  totalCheckIns: number;
  xp: number;
  level: number;
  streakFreezes: number;
  lastCheckInDateIst: string | null;
  checkedDates: string[];
  unlockedBadgeIds: string[];
  claimedCertIds: string[];
  completedMissionIds: string[];
}

export interface EcoCertification {
  id: string;
  title: string;
  subtitle: string;
  issuer: string;
  requiredBadges: number;
  requiredStreak: number;
  skills: string[];
  accentColor: string;
}

function makeTrackBadges(
  category: BadgeCategory,
  startIndex: number,
  metricKey: EcoBadge["metricKey"],
  unit: string,
  icon: string,
  color: string,
  defs: { title: string; desc: string; target: number; rarity: BadgeRarity; xp: number }[],
): EcoBadge[] {
  return defs.map((d, idx) => ({
    id: `badge-${startIndex + idx}`,
    index: startIndex + idx,
    title: d.title,
    description: d.desc,
    category,
    rarity: d.rarity,
    xp: d.xp,
    icon,
    color,
    target: d.target,
    unit,
    metricKey,
  }));
}

// Deterministic 50 Unique EcoSync Nexus Achievement Badges (5 tracks × 10 tiers)
export const BADGE_CATALOG: EcoBadge[] = [
  ...makeTrackBadges("solar", 1, "solar_kw", "kW", "solar_power", "#10D99A", [
    { title: "First Photon", desc: "Generate 1 kW active rooftop solar output.", target: 1, rarity: "Common", xp: 50 },
    { title: "Morning Harvester", desc: "Sustain 2.5 kW solar array generation.", target: 2.5, rarity: "Common", xp: 75 },
    { title: "Rooftop MPPT Sync", desc: "Reach 5 kW clean DC/AC solar conversion.", target: 5, rarity: "Common", xp: 100 },
    { title: "Noon Zenith Peak", desc: "Capture 8 kW residential PV irradiance.", target: 8, rarity: "Rare", xp: 150 },
    { title: "Microgrid Array Pro", desc: "Hit 15 kW distributed PV generation.", target: 15, rarity: "Rare", xp: 200 },
    { title: "Commercial Solar Chief", desc: "Generate 30 kW on commercial inverter bus.", target: 30, rarity: "Rare", xp: 275 },
    { title: "Clean Feed Exporter", desc: "Scale array output to 50 kW peak flow.", target: 50, rarity: "Epic", xp: 350 },
    { title: "Campus Clean Dynamo", desc: "Reach 75 kW synchronized microgrid PV.", target: 75, rarity: "Epic", xp: 450 },
    { title: "Suryanagar Solar Titan", desc: "Surpass 100 kW live solar farm generation.", target: 100, rarity: "Legendary", xp: 650 },
    { title: "Helios Megawatt Pioneer", desc: "Command 110+ kW clean generation output.", target: 110, rarity: "Legendary", xp: 900 },
  ]),
  ...makeTrackBadges("streak", 11, "streak_days", "days", "local_fire_department", "#FFB547", [
    { title: "Day-1 Spark", desc: "Complete your first Daily Eco Stack check-in.", target: 1, rarity: "Common", xp: 50 },
    { title: "Three-Day Pulse", desc: "Maintain a 3-day consecutive clean streak.", target: 3, rarity: "Common", xp: 90 },
    { title: "Weekly Guardian", desc: "Reach a 7-day unbroken energy check-in streak.", target: 7, rarity: "Common", xp: 150 },
    { title: "Fortnight Flow", desc: "Sustain 14 consecutive days of telemetry tracking.", target: 14, rarity: "Rare", xp: 220 },
    { title: "Habit Architect", desc: "Achieve 21 consecutive days of EcoSync check-ins.", target: 21, rarity: "Rare", xp: 300 },
    { title: "Solar Month Champion", desc: "Complete 30 days on your Daily Streak calendar.", target: 30, rarity: "Epic", xp: 450 },
    { title: "Bi-Monthly Sentinel", desc: "Hold a 60-day clean optimization streak.", target: 60, rarity: "Epic", xp: 600 },
    { title: "Quarter-Year Warden", desc: "Reach 90 continuous days of sustainability focus.", target: 90, rarity: "Epic", xp: 800 },
    { title: "Half-Year Solstice", desc: "Maintain a 180-day unbroken energy discipline.", target: 180, rarity: "Legendary", xp: 1200 },
    { title: "365-Day Eco Immortal", desc: "Complete a full solar year of daily clean streaks.", target: 365, rarity: "Legendary", xp: 2000 },
  ]),
  ...makeTrackBadges("grid", 21, "independence_pct", "%", "battery_charging_full", "#00D9FF", [
    { title: "Grid Reducer I", desc: "Achieve 15% self-powered grid independence.", target: 15, rarity: "Common", xp: 60 },
    { title: "Storage Starter", desc: "Reach 25% independent renewable supply.", target: 25, rarity: "Common", xp: 90 },
    { title: "Peak Tariff Dodger", desc: "Cross 35% clean microgrid self-sufficiency.", target: 35, rarity: "Common", xp: 120 },
    { title: "Balanced Hybrid Bus", desc: "Sustain 45% local PV + BESS independence.", target: 45, rarity: "Rare", xp: 180 },
    { title: "Half-Off Grid Tie", desc: "Power 50%+ load locally via clean assets.", target: 50, rarity: "Rare", xp: 240 },
    { title: "Battery Arbitrage Ace", desc: "Attain 65% local energy independence.", target: 65, rarity: "Rare", xp: 320 },
    { title: "EV & Storage Synergy", desc: "Hit 75% clean self-consumption ratio.", target: 75, rarity: "Epic", xp: 420 },
    { title: "Near-Autonomous Node", desc: "Reach 84%+ grid independence score.", target: 84, rarity: "Epic", xp: 550 },
    { title: "Microgrid Island Master", desc: "Exceed 90% zero-utility reliance.", target: 90, rarity: "Legendary", xp: 750 },
    { title: "Net-Zero Fortress", desc: "Achieve 96%+ near-total grid autonomy.", target: 96, rarity: "Legendary", xp: 1000 },
  ]),
  ...makeTrackBadges("carbon", 31, "carbon_kg", "kg", "eco", "#397BFF", [
    { title: "First Carbon Drop", desc: "Avoid your first 10 kg of CO2e grid emissions.", target: 10, rarity: "Common", xp: 50 },
    { title: "Tree Sapling Saver", desc: "Offset 50 kg CO2e (equivalent to 2 mature trees).", target: 50, rarity: "Common", xp: 85 },
    { title: "100kg Clean Milestone", desc: "Prevent 100 kg CO2e through solar self-use.", target: 100, rarity: "Common", xp: 130 },
    { title: "Quarter-Tonne Guardian", desc: "Avoid 250 kg of fossil utility generation.", target: 250, rarity: "Rare", xp: 200 },
    { title: "Half-Tonne Steward", desc: "Reach 500 kg cumulative CO2e emissions saved.", target: 500, rarity: "Rare", xp: 300 },
    { title: "One-Tonne Pioneer", desc: "Cross 1,000 kg (1 tonne) Scope-2 CO2 avoided.", target: 1000, rarity: "Epic", xp: 450 },
    { title: "Fleet Decarbonizer", desc: "Eliminate 2,500 kg CO2e across smart loads.", target: 2500, rarity: "Epic", xp: 620 },
    { title: "5-Tonne Climate Shield", desc: "Prevent 5,000 kg CO2e in grid carbon impact.", target: 5000, rarity: "Epic", xp: 820 },
    { title: "Suryanagar Zero Hero", desc: "Offset 10,000 kg (10 tonnes) CO2e emissions.", target: 10000, rarity: "Legendary", xp: 1100 },
    { title: "Planetary Carbon Legend", desc: "Save 12,000+ kg CO2e across microgrid hubs.", target: 12000, rarity: "Legendary", xp: 1500 },
  ]),
  ...makeTrackBadges("ai", 41, "ai_actions", "actions", "auto_awesome", "#9466FF", [
    { title: "Copilot Initiated", desc: "Execute your first EcoSync AI recommendation.", target: 1, rarity: "Common", xp: 60 },
    { title: "Smart Trigger Builder", desc: "Complete 2 AI or automation rule actions.", target: 2, rarity: "Common", xp: 90 },
    { title: "Off-Peak EV Strategist", desc: "Trigger 3 AI optimization or streak check-ins.", target: 3, rarity: "Common", xp: 130 },
    { title: "Twin Inspector Pro", desc: "Reach 5 cumulative AI & control actions.", target: 5, rarity: "Rare", xp: 190 },
    { title: "Anomaly Hunter", desc: "Complete 8 smart dispatch or diagnostic steps.", target: 8, rarity: "Rare", xp: 260 },
    { title: "Ridge Forecast Scholar", desc: "Accumulate 12 AI & forecasting milestones.", target: 12, rarity: "Rare", xp: 340 },
    { title: "Bilingual Command Ace", desc: "Hit 16 intelligent operations across sites.", target: 16, rarity: "Epic", xp: 450 },
    { title: "Blackout Drill Captain", desc: "Complete 20 resilience & optimization runs.", target: 20, rarity: "Epic", xp: 600 },
    { title: "Autonomous OS Master", desc: "Achieve 25 smart grid orchestration actions.", target: 25, rarity: "Legendary", xp: 850 },
    { title: "Nexora Visionary Crown", desc: "Unlock 30 total EcoSync OS AI & control actions.", target: 30, rarity: "Legendary", xp: 1200 },
  ]),
];

export const CERTIFICATIONS_CATALOG: EcoCertification[] = [
  {
    id: "cert-microgrid-op",
    title: "Certified EcoSync Microgrid Operator",
    subtitle: "Distributed Solar, LiFePO4 BESS & Telemetry Conservation",
    issuer: "EcoSync Nexus · Nexora Team",
    requiredBadges: 6,
    requiredStreak: 1,
    skills: ["Microgrid Dispatch", "Solar-BESS Balancing", "3D Digital Twin Telemetry"],
    accentColor: "#10D99A",
  },
  {
    id: "cert-ai-tariff",
    title: "AI Energy Forecasting & Tariff Strategist",
    subtitle: "Chronological Demand Forecasting & TOU Arbitrage Optimization",
    issuer: "EcoSync Nexus · Nexora Team",
    requiredBadges: 12,
    requiredStreak: 3,
    skills: ["Time-Series Forecasting", "EV Off-Peak Scheduling", "Tariff Cost Engineering"],
    accentColor: "#00D9FF",
  },
  {
    id: "cert-carbon-zero",
    title: "Scope-2 Decarbonization & Resilience Specialist",
    subtitle: "Verified CO2e Accounting, Islanding & Load Priority Management",
    issuer: "EcoSync Nexus · Nexora Team",
    requiredBadges: 18,
    requiredStreak: 7,
    skills: ["Carbon Accounting", "Power Outage Resilience", "Smart Device Shedding"],
    accentColor: "#397BFF",
  },
  {
    id: "cert-nexora-master",
    title: "Nexora v5.0 Master Clean Energy Architect",
    subtitle: "Full-Stack Autonomous Grid Orchestration & Sustainability Leadership",
    issuer: "EcoSync Nexus · Nexora Team",
    requiredBadges: 28,
    requiredStreak: 14,
    skills: ["Enterprise Energy OS", "Automated Rule Engineering", "Multi-Site Microgrids"],
    accentColor: "#9466FF",
  },
];

export const DAILY_MISSIONS = [
  { id: "m-solar", title: "Inspect Live Solar Generation", xp: 40, route: "/solar" },
  { id: "m-forecast", title: "Review 24h AI Load Forecast", xp: 50, route: "/forecast" },
  { id: "m-twin", title: "Explore 3D Digital Twin Energy Flow", xp: 60, route: "/digital-twin" },
];

export function getIstDateStr(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function loadStreakState(userKey: string): DailyStreakState {
  const storageKey = `ecosync-streak-v5-${userKey || "demo"}`;
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyStreakState>;
      return {
        currentStreak: parsed.currentStreak ?? 3,
        longestStreak: parsed.longestStreak ?? 5,
        totalCheckIns: parsed.totalCheckIns ?? 3,
        xp: parsed.xp ?? 420,
        level: parsed.level ?? 3,
        streakFreezes: parsed.streakFreezes ?? 1,
        lastCheckInDateIst: parsed.lastCheckInDateIst ?? null,
        checkedDates: Array.isArray(parsed.checkedDates) ? parsed.checkedDates : [],
        unlockedBadgeIds: Array.isArray(parsed.unlockedBadgeIds) ? parsed.unlockedBadgeIds : [],
        claimedCertIds: Array.isArray(parsed.claimedCertIds) ? parsed.claimedCertIds : [],
        completedMissionIds: Array.isArray(parsed.completedMissionIds) ? parsed.completedMissionIds : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  const today = new Date();
  const prev1 = new Date(today.getTime() - 86400000);
  const prev2 = new Date(today.getTime() - 2 * 86400000);
  return {
    currentStreak: 3,
    longestStreak: 5,
    totalCheckIns: 3,
    xp: 420,
    level: 3,
    streakFreezes: 1,
    lastCheckInDateIst: null,
    checkedDates: [getIstDateStr(prev2), getIstDateStr(prev1)],
    unlockedBadgeIds: [],
    claimedCertIds: [],
    completedMissionIds: [],
  };
}

export function saveStreakState(userKey: string, state: DailyStreakState): void {
  const storageKey = `ecosync-streak-v5-${userKey || "demo"}`;
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function evaluateAllBadges(
  metrics: { solarKw: number; streakDays: number; independencePct: number; carbonKg: number; aiActions: number },
  persistedUnlocked: string[] = [],
): EvaluatedBadge[] {
  return BADGE_CATALOG.map((b) => {
    const val =
      b.metricKey === "solar_kw"
        ? metrics.solarKw
        : b.metricKey === "streak_days"
          ? metrics.streakDays
          : b.metricKey === "independence_pct"
            ? metrics.independencePct
            : b.metricKey === "carbon_kg"
              ? metrics.carbonKg
              : metrics.aiActions;
    const progressPct = Math.min(100, Math.round((val / Math.max(0.01, b.target)) * 100));
    const unlocked = val >= b.target || persistedUnlocked.includes(b.id);
    return {
      ...b,
      current: Number(val.toFixed(1)),
      progressPct: unlocked ? 100 : progressPct,
      unlocked,
    };
  });
}

export type AvatarStyle = "cyber-architect" | "bio-circuit" | "orbital-halo" | "prism-emerald" | "solar-nexus";

export function generateAiAvatarDataUrl(params: {
  name: string;
  prompt: string;
  style: AvatarStyle;
  accentColor: string;
  seed: number;
  showInitials?: boolean;
}): string {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const hashBase = Array.from(`${params.name}:${params.prompt}:${params.style}`).reduce(
    (acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 100000,
    params.seed * 97 + 13,
  );
  const rand = (step: number) => ((Math.sin(hashBase + step * 12.9898) * 43758.5453) % 1 + 1) % 1;

  // Background Radial Nebula
  const bgGrad = ctx.createRadialGradient(256, 220, 30, 256, 256, 360);
  bgGrad.addColorStop(0, `${params.accentColor}44`);
  bgGrad.addColorStop(0.55, "#091321");
  bgGrad.addColorStop(1, "#050B14");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Neural Hex Grid Lines
  ctx.strokeStyle = `${params.accentColor}26`;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.arc(256, 256, 60 + i * 22, rand(i) * Math.PI, rand(i) * Math.PI + Math.PI * 1.35);
    ctx.stroke();
  }

  // Geometric AI Facets
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = i % 2 === 0 ? `${params.accentColor}22` : "#00D9FF18";
    ctx.beginPath();
    const x1 = 96 + rand(i * 3) * 320;
    const y1 = 96 + rand(i * 3 + 1) * 320;
    const r = 18 + rand(i * 3 + 2) * 52;
    ctx.moveTo(x1, y1 - r);
    ctx.lineTo(x1 + r * 0.86, y1 + r * 0.5);
    ctx.lineTo(x1 - r * 0.86, y1 + r * 0.5);
    ctx.closePath();
    ctx.fill();
  }

  // Outer Signature Energy Ring
  ctx.strokeStyle = params.accentColor;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 204, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#00D9FF";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(256, 256, 186, rand(5), rand(5) + Math.PI * 1.7);
  ctx.stroke();
  ctx.setLineDash([]);

  // Futuristic Eco-Architect Silhouette Portrait
  const silGrad = ctx.createLinearGradient(160, 140, 350, 440);
  silGrad.addColorStop(0, params.accentColor);
  silGrad.addColorStop(1, "#00D9FF");
  ctx.fillStyle = "#101C2C";
  ctx.strokeStyle = silGrad;
  ctx.lineWidth = 4;

  // Shoulders bust
  ctx.beginPath();
  ctx.moveTo(126, 446);
  ctx.quadraticCurveTo(145, 340, 256, 336);
  ctx.quadraticCurveTo(367, 340, 386, 446);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head / Visor
  ctx.beginPath();
  ctx.arc(256, 232, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing Holographic Visor Band
  ctx.fillStyle = params.accentColor;
  ctx.beginPath();
  ctx.roundRect(204, 214, 104, 24, 12);
  ctx.fill();

  // Telemetry Core Chest Node
  ctx.fillStyle = "#00D9FF";
  ctx.beginPath();
  ctx.arc(256, 384, 14, 0, Math.PI * 2);
  ctx.fill();

  if (params.showInitials !== false) {
    const initials = (params.name || "NX")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join("");
    ctx.fillStyle = "#F4F8FF";
    ctx.font = "bold 28px monospace";
    ctx.textAlign = "center";
    ctx.fillText(initials || "NX", 256, 434);
  }

  return canvas.toDataURL("image/png");
}

export function generateBadgeCardPng(badge: EcoBadge, userName: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 520;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = "#050B14";
  ctx.fillRect(0, 0, 960, 520);

  const grad = ctx.createLinearGradient(0, 0, 960, 520);
  grad.addColorStop(0, "#091321");
  grad.addColorStop(1, "#101C2C");
  ctx.fillStyle = grad;
  ctx.strokeStyle = badge.color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(24, 24, 912, 472, 24);
  ctx.fill();
  ctx.stroke();

  // Emblem Circle
  ctx.fillStyle = `${badge.color}22`;
  ctx.beginPath();
  ctx.arc(170, 260, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = badge.color;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = badge.color;
  ctx.font = "bold 46px monospace";
  ctx.textAlign = "center";
  ctx.fillText(`#${String(badge.index).padStart(2, "0")}`, 170, 276);

  ctx.textAlign = "left";
  ctx.fillStyle = badge.color;
  ctx.font = "bold 18px monospace";
  ctx.fillText(`ECOSYNC NEXUS v5.0 · ${badge.rarity.toUpperCase()} BADGE · +${badge.xp} XP`, 300, 118);

  ctx.fillStyle = "#F4F8FF";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText(badge.title, 300, 184);

  ctx.fillStyle = "#94A8C0";
  ctx.font = "22px sans-serif";
  ctx.fillText(badge.description.slice(0, 62), 300, 236);

  ctx.fillStyle = "#10D99A";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(`Awarded to: ${userName}`, 300, 326);

  ctx.fillStyle = "#94A8C0";
  ctx.font = "17px monospace";
  ctx.fillText(`Issued IST: ${getIstDateStr()} · Nexora Team (Leader: Ranjeet Kumar)`, 300, 426);

  return canvas.toDataURL("image/png");
}

export function generateCertificatePng(cert: EcoCertification, userName: string, certCode: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = "#050B14";
  ctx.fillRect(0, 0, 1200, 800);

  ctx.strokeStyle = cert.accentColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(32, 32, 1136, 736);
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 52, 1096, 696);

  ctx.fillStyle = cert.accentColor;
  ctx.font = "bold 20px monospace";
  ctx.textAlign = "center";
  ctx.fillText("ECOSYNC NEXUS v5.0 · OFFICIAL CREDENTIAL", 600, 130);

  ctx.fillStyle = "#F4F8FF";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText("Certificate of Energy Achievement", 600, 200);

  ctx.fillStyle = "#94A8C0";
  ctx.font = "22px sans-serif";
  ctx.fillText("This certifies that", 600, 275);

  ctx.fillStyle = "#10D99A";
  ctx.font = "bold 54px sans-serif";
  ctx.fillText(userName, 600, 355);

  ctx.fillStyle = "#F4F8FF";
  ctx.font = "bold 30px sans-serif";
  ctx.fillText(cert.title, 600, 435);

  ctx.fillStyle = "#94A8C0";
  ctx.font = "20px sans-serif";
  ctx.fillText(cert.subtitle, 600, 480);

  ctx.fillStyle = "#00D9FF";
  ctx.font = "18px monospace";
  ctx.fillText(`Skills Verified: ${cert.skills.join(" · ")}`, 600, 545);

  ctx.textAlign = "left";
  ctx.fillStyle = "#F4F8FF";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("Ranjeet Kumar", 120, 665);
  ctx.fillStyle = "#94A8C0";
  ctx.font = "16px sans-serif";
  ctx.fillText("Team Leader, Nexora Team", 120, 695);

  ctx.textAlign = "right";
  ctx.fillStyle = "#10D99A";
  ctx.font = "18px monospace";
  ctx.fillText(`Credential ID: ${certCode}`, 1080, 665);
  ctx.fillStyle = "#94A8C0";
  ctx.fillText(`Issued (IST): ${getIstDateStr()}`, 1080, 695);

  return canvas.toDataURL("image/png");
}

export function buildSocialShareUrls(params: {
  title: string;
  summary: string;
  appUrl?: string;
  certName?: string;
  certId?: string;
}) {
  const url = params.appUrl || (typeof window !== "undefined" ? window.location.origin : "https://ecosync-nexus-app.vercel.app");
  const fullMsg = `${params.title} — ${params.summary} Check out EcoSync Nexus v5.0: ${url}`;
  const encodedMsg = encodeURIComponent(fullMsg);
  const encodedUrl = encodeURIComponent(url);
  const now = new Date();

  const linkedinPost = `https://www.linkedin.com/feed/?shareActive=true&text=${encodedMsg}`;
  const whatsapp = `https://wa.me/?text=${encodedMsg}`;
  const twitter = `https://twitter.com/intent/tweet?text=${encodedMsg}`;
  const linkedinCertification = params.certName
    ? `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(params.certName)}&organizationName=${encodeURIComponent("EcoSync Nexus (Nexora Team)")}&issueYear=${now.getFullYear()}&issueMonth=${now.getMonth() + 1}&certId=${encodeURIComponent(params.certId || "NX-2026")}&certUrl=${encodedUrl}`
    : null;

  return { linkedinPost, whatsapp, twitter, linkedinCertification };
}
