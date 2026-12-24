import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useAuth } from "../context/AuthContext";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";

export const NotificationsPage: React.FC = () => {
  const { activeSiteId } = useEcoSync();
  const [sev, setSev] = useState<"all" | "warning" | "info" | "critical">("all");
  const qc = useQueryClient();

  const notifsQuery = useQuery({
    queryKey: ["notifications", activeSiteId],
    queryFn: () =>
      apiFetch<{ id: string; severity: string; title: string; message: string; link_route: string; is_read: boolean; timestamp_utc: string }[]>(
        `/api/sites/${activeSiteId}/notifications`,
      ),
  });

  const toggleReadMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/notifications/${id}/read`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications", activeSiteId] }),
  });

  const rows = (notifsQuery.data || []).filter((n) => sev === "all" || n.severity === sev);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        {(["all", "critical", "warning", "info"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSev(s)}
            className={`px-3 py-1.5 rounded-full text-label-sm uppercase ${sev === s ? "bg-emerald-green text-on-emerald-green" : "bg-light-surface-container dark:bg-dark-surface-container"}`}
          >
            {s}
          </button>
        ))}
      </div>

      {rows.map((n) => (
        <div key={n.id} className={`rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border p-4 flex flex-wrap items-center justify-between gap-3 ${n.is_read ? "border-light-outline-variant dark:border-dark-outline-variant opacity-75" : "border-emerald-green/40"}`}>
          <div>
            <h3 className="font-title text-title-md">{n.title}</h3>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{n.message}</p>
            <Link to={n.link_route} className="text-label-sm text-cyan-accent hover:underline mt-1 inline-block">
              Open Related View →
            </Link>
          </div>
          <button type="button" onClick={() => toggleReadMut.mutate(n.id)} className="px-3 py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-label-sm">
            {n.is_read ? "Mark Unread" : "Mark Read"}
          </button>
        </div>
      ))}
    </div>
  );
};

export const PropertiesPage: React.FC = () => {
  const { sites, activeSiteId, setActiveSite, pushToast, refreshAll } = useEcoSync();
  const [name, setName] = useState("");
  const [siteType, setSiteType] = useState<"home" | "commercial" | "microgrid">("commercial");

  const createMut = useMutation({
    mutationFn: () =>
      apiFetch("/api/sites", {
        method: "POST",
        body: JSON.stringify({
          name,
          site_type: siteType,
          timezone: "Asia/Kolkata",
          currency: "INR",
          solar_capacity_kw: 25,
          battery_capacity_kwh: 60,
          feeder_limit_kw: 45,
        }),
      }),
    onSuccess: () => {
      setName("");
      refreshAll();
      pushToast("New property added", "success");
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-wrap gap-3 items-center">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New property name..." className="flex-1 min-w-[200px] rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2 text-body-sm" />
        <select value={siteType} onChange={(e) => setSiteType(e.target.value as typeof siteType)} className="rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-sm">
          <option value="home">Smart Home</option>
          <option value="commercial">Commercial</option>
          <option value="microgrid">Microgrid</option>
        </select>
        <button type="button" disabled={!name.trim()} onClick={() => createMut.mutate()} className="px-4 py-2 min-h-[42px] rounded-full bg-emerald-green text-on-emerald-green text-label-sm disabled:opacity-50">
          Create Property
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sites.map((s) => (
          <div key={s.id} className={`rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border p-5 flex flex-col justify-between gap-3 ${s.id === activeSiteId ? "border-emerald-green" : "border-light-outline-variant dark:border-dark-outline-variant"}`}>
            <div>
              <h3 className="font-headline text-headline-sm">{s.name}</h3>
              <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {s.location_label} · {s.timezone} · {s.currency}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-mono-sm">
                <div>Solar: {s.snapshot.solar_kw} kW</div>
                <div>Load: {s.snapshot.building_load_kw} kW</div>
                <div>Battery: {s.snapshot.battery_soc_pct}%</div>
                <div>Indep: {s.snapshot.grid_independence_pct}%</div>
              </div>
            </div>
            <button type="button" onClick={() => setActiveSite(s.id)} className={`px-4 py-2 rounded-full text-label-sm ${s.id === activeSiteId ? "bg-emerald-green text-on-emerald-green" : "bg-light-surface-container dark:bg-dark-surface-container"}`}>
              {s.id === activeSiteId ? "Active Site" : "Switch to Site"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminPage: React.FC = () => {
  const { appState, updateState, pushToast, refreshAll } = useEcoSync();
  const [checkMsg, setCheckMsg] = useState<string | null>(null);
  const qc = useQueryClient();

  const adminQuery = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () =>
      apiFetch<{
        active_role: string;
        demo_users: { id: string; name: string; role: string; scope: string }[];
        fleet_summary: { total_sites: number; total_devices: number; online: number; standby: number; offline: number };
        activity_log: { id: number; site_id: string; actor_role: string; actor_name: string; action: string; target: string; timestamp_utc: string }[];
      }>("/api/admin/overview"),
  });

  const checkAccess = async () => {
    try {
      const res = await apiFetch<{ message: string }>("/api/admin/role-check", { method: "POST" });
      setCheckMsg(`200 OK — ${res.message}`);
      pushToast(res.message, "success");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Access Denied";
      setCheckMsg(`403 Blocked — ${msg}`);
      pushToast(msg, "error");
    }
  };

  const recoverAll = async () => {
    try {
      const res = await apiFetch<{ recovered_count: number }>("/api/admin/fleet/recover-all", { method: "POST" });
      qc.invalidateQueries({ queryKey: ["admin-overview"] });
      refreshAll();
      pushToast(`Recovered ${res.recovered_count} offline device(s)`, "success");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Blocked", "error");
    }
  };

  const role = appState?.active_role || "admin";
  const d = adminQuery.data;

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-sm">Role-Based Access & Fleet Control</h2>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Active Demo Role: <strong className="uppercase">{role}</strong> (switch to Viewer to verify server-side 403 blocking)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => updateState({ active_role: "admin" })} className={`px-4 py-2 rounded-full text-label-sm ${role === "admin" ? "bg-emerald-green text-on-emerald-green" : "bg-light-surface-container dark:bg-dark-surface-container"}`}>
            Act as Admin
          </button>
          <button type="button" onClick={() => updateState({ active_role: "viewer" })} className={`px-4 py-2 rounded-full text-label-sm ${role === "viewer" ? "bg-warning text-black" : "bg-light-surface-container dark:bg-dark-surface-container"}`}>
            Act as Viewer
          </button>
          <button type="button" onClick={checkAccess} className="px-4 py-2 rounded-full bg-electric-blue text-white text-label-sm">
            Test Admin Guard
          </button>
          <button type="button" onClick={recoverAll} className="px-4 py-2 rounded-full bg-cyan-accent text-on-cyan-accent text-label-sm">
            Recover Offline Fleet
          </button>
        </div>
      </div>

      {checkMsg && <div className="p-3 rounded-xl bg-dark-surface-container border border-dark-outline-variant font-mono text-mono-sm">{checkMsg}</div>}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
          <span className="text-label-sm">Total Sites</span>
          <p className="font-mono text-mono-lg">{d?.fleet_summary.total_sites ?? 3}</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
          <span className="text-label-sm">Total Fleet Devices</span>
          <p className="font-mono text-mono-lg">{d?.fleet_summary.total_devices ?? 48}</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
          <span className="text-label-sm">Online</span>
          <p className="font-mono text-mono-lg text-emerald-green">{d?.fleet_summary.online ?? 0}</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
          <span className="text-label-sm">Standby</span>
          <p className="font-mono text-mono-lg">{d?.fleet_summary.standby ?? 0}</p>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
          <span className="text-label-sm">Offline</span>
          <p className="font-mono text-mono-lg text-error">{d?.fleet_summary.offline ?? 0}</p>
        </div>
      </div>

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 overflow-x-auto">
        <h3 className="font-headline text-headline-sm mb-3">Audit & Activity Log</h3>
        <table className="w-full text-left text-body-sm">
          <thead>
            <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <th className="py-2 pr-3">Timestamp (UTC)</th>
              <th className="py-2 pr-3">Actor</th>
              <th className="py-2 pr-3">Action</th>
              <th className="py-2">Target</th>
            </tr>
          </thead>
          <tbody>
            {(d?.activity_log || []).map((l) => (
              <tr key={l.id} className="border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                <td className="py-2 pr-3 font-mono text-mono-sm">{l.timestamp_utc.slice(0, 19)}</td>
                <td className="py-2 pr-3">{l.actor_name} ({l.actor_role})</td>
                <td className="py-2 pr-3 font-mono text-emerald-green">{l.action}</td>
                <td className="py-2">{l.target}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ProfilePage: React.FC = () => {
  const { appState, updateState, pushToast } = useEcoSync();
  const { authenticated, user, sessions, revokeSession, refreshAuth } = useAuth();
  const [name, setName] = useState(user?.full_name || appState?.profile_json?.name || "Ranjeet Kumar");
  const [title, setTitle] = useState(appState?.profile_json?.role_title || "Team Leader · Energy Systems Architect");
  const [email, setEmail] = useState(user?.email || appState?.profile_json?.email || "ranjeet.kumar@nexora.energy");

  useEffect(() => {
    if (user) {
      setName(user.full_name);
      setEmail(user.email);
    }
  }, [user]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateState({ profile_json: { name, role_title: title, email } });
    pushToast("Operator profile saved", "success");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
      <form onSubmit={saveProfile} className="lg:col-span-7 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="font-headline text-headline-sm">Operator Profile & Account</h2>
          <span className={`px-3 py-1 rounded-full font-label text-label-sm ${authenticated ? "bg-emerald-green/15 text-emerald-green" : "bg-sky-blue/15 text-sky-blue"}`}>
            {authenticated ? `Authenticated (${user?.role || "operator"})` : "Demo Guest Mode"}
          </span>
        </div>
        {authenticated && user && (
          <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Signed in as <span className="text-emerald-green">{user.full_name}</span> · {user.email}
          </p>
        )}
        <label className="flex flex-col gap-1 text-label-sm">
          <span>Full Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2" />
        </label>
        <label className="flex flex-col gap-1 text-label-sm">
          <span>Role Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2" />
        </label>
        <label className="flex flex-col gap-1 text-label-sm">
          <span>Account / Demo Email</span>
          <input value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2" />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="px-5 py-2.5 min-h-[44px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md">
            Save Profile
          </button>
          {authenticated ? (
            <Link to="/logout" className="px-5 py-2.5 min-h-[44px] inline-flex items-center rounded-full border border-rose-alert/40 text-rose-alert font-label text-label-md">
              Sign Out
            </Link>
          ) : (
            <>
              <Link to="/login" className="px-5 py-2.5 min-h-[44px] inline-flex items-center rounded-full border border-emerald-green/40 text-emerald-green font-label text-label-md">
                Sign In
              </Link>
              <Link to="/register" className="px-5 py-2.5 min-h-[44px] inline-flex items-center rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">
                Create Account
              </Link>
            </>
          )}
        </div>
      </form>

      <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-headline text-title-lg">Session Management</h3>
          <button
            type="button"
            onClick={() => refreshAuth()}
            className="px-3 py-1 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
          >
            Refresh
          </button>
        </div>
        {!authenticated ? (
          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-col gap-3">
            <p>You are currently exploring EcoSync Nexus without signing in. Sign in to create and manage persistent server sessions, OTP verification, and role-protected operator controls.</p>
            <div className="flex gap-2">
              <Link to="/login" className="px-4 py-2 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-sm">
                Sign In Now
              </Link>
              <Link to="/splash" className="px-4 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm">
                Auth Flow Start
              </Link>
            </div>
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">No active sessions returned.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <div className="flex flex-col min-w-0">
                  <span className="font-label text-label-sm truncate">{s.user_agent || "Browser Session"}</span>
                  <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {s.is_current ? "Current Session · " : ""}Expires {s.expires_utc.slice(0, 10)}
                  </span>
                </div>
                {!s.is_current ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await revokeSession(s.id);
                      pushToast("Session revoked", "info");
                    }}
                    className="px-3 py-1 rounded-full border border-rose-alert/40 text-rose-alert font-label text-label-sm shrink-0"
                  >
                    Revoke
                  </button>
                ) : (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-green/15 text-emerald-green font-label text-label-sm shrink-0">Active</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const SubscriptionPage: React.FC = () => {
  const { appState, updateState, pushToast } = useEcoSync();
  const [cycle, setCycle] = useState<"monthly" | "annual">((appState?.subscription_json?.billing_cycle as "monthly" | "annual") || "monthly");
  const currentTier = appState?.subscription_json?.tier || "Nexus Pro Microgrid (Demo)";

  const plans = [
    { name: "Smart Home Starter (Demo)", monthly: "$0", annual: "$0", desc: "1 site · 25 IoT nodes · Local AI rules" },
    { name: "Nexus Pro Microgrid (Demo)", monthly: "$0 Demo", annual: "$0 Demo", desc: "10 sites · 500 IoT nodes · 3D Twin & P2P" },
    { name: "Enterprise Utility Grid (Demo)", monthly: "$0 Demo", annual: "$0 Demo", desc: "Unlimited DERMS · Custom Tariff API" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
        <div>
          <h2 className="font-headline text-headline-sm">Demonstration Plans (No Payment Required)</h2>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Simulated subscription tier selector — zero real billing or charges.</p>
        </div>
        <div className="flex gap-1 p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container">
          <button type="button" onClick={() => setCycle("monthly")} className={`px-3 py-1 rounded-full text-label-sm ${cycle === "monthly" ? "bg-emerald-green text-on-emerald-green" : ""}`}>
            Monthly
          </button>
          <button type="button" onClick={() => setCycle("annual")} className={`px-3 py-1 rounded-full text-label-sm ${cycle === "annual" ? "bg-emerald-green text-on-emerald-green" : ""}`}>
            Annual
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((p) => (
          <div key={p.name} className={`rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border p-5 flex flex-col justify-between gap-4 ${currentTier === p.name ? "border-emerald-green" : "border-light-outline-variant dark:border-dark-outline-variant"}`}>
            <div>
              <h3 className="font-headline text-headline-sm">{p.name}</h3>
              <p className="font-mono text-mono-lg text-emerald-green mt-2">{cycle === "monthly" ? p.monthly : p.annual}</p>
              <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">{p.desc}</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await updateState({ subscription_json: { tier: p.name, billing_cycle: cycle } });
                pushToast(`Selected ${p.name}`, "success");
              }}
              className="px-4 py-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-label-sm"
            >
              {currentTier === p.name ? "Current Demo Plan" : "Select Demo Plan"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const { appState, theme, language, mode, updateState, setMode, refreshAll, pushToast } = useEcoSync();
  const [confirmReset, setConfirmReset] = useState(false);

  const handleResetDemo = async () => {
    setConfirmReset(false);
    try {
      await apiFetch("/api/admin/reset", { method: "POST" });
      localStorage.removeItem("ecosync-active-site");
      refreshAll();
      pushToast("Demo database reset to clean 90-day fixtures", "success");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Reset failed", "error");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-7 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4">
        <h2 className="font-headline text-headline-sm">Platform Preferences & Simulation Controls</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Theme</span>
            <select value={theme} onChange={(e) => updateState({ theme: e.target.value as "dark" | "light" })} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2">
              <option value="dark">Dark Telemetry</option>
              <option value="light">Light Daylight</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Language (Nexus AI & Preferences)</span>
            <select value={language} onChange={(e) => updateState({ language: e.target.value as "en" | "hi" })} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2">
              <option value="en">English (EN)</option>
              <option value="hi">हिन्दी (HI)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Display Currency (Explicit FX: 1 USD = ₹84 = €0.92)</span>
            <select value={appState?.display_currency || "SITE"} onChange={(e) => updateState({ display_currency: e.target.value as "SITE" | "USD" | "INR" | "EUR" })} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2">
              <option value="SITE">Site Native Currency</option>
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Simulation Mode</span>
            <select value={mode} onChange={(e) => setMode(e.target.value as "live" | "reference")} className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2">
              <option value="live">Live Interactive Simulator</option>
              <option value="reference">Frozen Reference Snapshot</option>
            </select>
          </label>
        </div>

        <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="font-title text-title-md">Reset Demonstration Environment</p>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Restores deterministic 90-day intervals, 16 devices per site, and default schedules.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2 min-h-[44px] rounded-full bg-error text-white font-label text-label-md"
          >
            Reset Demo Data
          </button>
        </div>
      </div>

      {/* Exact Required Credits in Settings & About */}
      <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-md bg-light-surface-container-low px-2.5 py-1.5 border border-light-outline-variant">
            <img src="/assets/ecosync-logo.png" alt="EcoSync Nexus Logo" className="h-10 w-auto object-contain" />
          </div>
          <div>
            <h2 className="font-headline text-headline-sm">About EcoSync Nexus</h2>
            <span className="text-label-sm text-emerald-green">Demo Build v4.2</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1.5">
          <p className="font-headline text-title-lg">EcoSync Nexus</p>
          <p className="text-body-md">Intelligent IoT & AI-Driven Micro-Energy Optimization Platform</p>
          <p className="text-body-md font-medium text-emerald-green mt-1">Developed by Nexora Team</p>
          <p className="text-body-md">Team Leader — Ranjeet Kumar</p>
          <p className="text-body-sm text-cyan-accent mt-1">Intelligent Energy. Connected Everywhere.</p>
        </div>

        <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Optional hardware MQTT broker and external LLM API keys are disabled by default; all telemetry, forecasting, and AI rules execute locally in safe demo mode.
        </p>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset EcoSync Nexus Demo?"
        message="This will clear custom paired devices, schedules, and rule edits and re-seed all 90-day fixtures across all sites."
        confirmLabel="Confirm Reset"
        danger
        onConfirm={handleResetDemo}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
};
