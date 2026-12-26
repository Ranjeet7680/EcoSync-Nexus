import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useAuth } from "../context/AuthContext";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";
import {
  activeFirebaseProjectId,
  resendFirebaseVerification,
  updateFirebaseDisplayProfile,
} from "../lib/firebase";
import {
  BADGE_CATALOG,
  buildSocialShareUrls,
  evaluateAllBadges,
  generateAiAvatarDataUrl,
  loadStreakState,
  type AvatarStyle,
} from "../lib/gamificationEngine";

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
  const { appState, snapshot, updateState, pushToast } = useEcoSync();
  const { authenticated, user, firebaseUser, firebaseReady, sessions, revokeSession, refreshAuth } = useAuth();
  const [name, setName] = useState(user?.full_name || appState?.profile_json?.name || "Ranjeet Kumar");
  const [title, setTitle] = useState(appState?.profile_json?.role_title || "Team Leader · Energy Systems Architect");
  const [email, setEmail] = useState(user?.email || appState?.profile_json?.email || "ranjeet.kumar@nexora.energy");
  const [avatarUrl, setAvatarUrl] = useState(appState?.profile_json?.avatar_url || user?.photoURL || "");
  const [aiPrompt, setAiPrompt] = useState("Solar Architect Holographic Visor");
  const [aiStyle, setAiStyle] = useState<AvatarStyle>("cyber-architect");
  const [aiColor, setAiColor] = useState("#10D99A");
  const [aiSeed, setAiSeed] = useState(1);

  useEffect(() => {
    if (user) {
      setName(user.full_name);
      setEmail(user.email);
      if (!appState?.profile_json?.avatar_url && user.photoURL) {
        setAvatarUrl(user.photoURL);
      }
    }
  }, [user, appState?.profile_json?.avatar_url]);

  const userKey = user?.email || user?.id || email || "demo";
  const streak = loadStreakState(userKey);
  const evaluated = evaluateAllBadges(
    {
      solarKw: snapshot?.solar_kw ?? 6.42,
      streakDays: streak.currentStreak,
      independencePct: snapshot?.grid_independence_pct ?? 84,
      carbonKg: snapshot?.carbon_saved_kg ?? 148,
      aiActions: streak.totalCheckIns + streak.completedMissionIds.length + 2,
    },
    streak.unlockedBadgeIds,
  );
  const unlockedBadgesCount = evaluated.filter((b) => b.unlocked).length;
  const socialProfileLinks = buildSocialShareUrls({
    title: `${name} reached Level ${streak.level} (${streak.currentStreak}-day streak, ${unlockedBadgesCount}/${BADGE_CATALOG.length} badges) on EcoSync Nexus`,
    summary: `Monitoring clean energy & carbon reduction on EcoSync Nexus v5.0`,
  });

  const handleGenerateAiDp = () => {
    const nextSeed = aiSeed + 1;
    setAiSeed(nextSeed);
    const dataUrl = generateAiAvatarDataUrl({
      name,
      prompt: aiPrompt,
      style: aiStyle,
      accentColor: aiColor,
      seed: nextSeed,
      showInitials: true,
    });
    setAvatarUrl(dataUrl);
    pushToast("Generated fresh AI Operator DP!", "success");
  };

  const handleApplyAvatar = async () => {
    await updateState({ profile_json: { name, role_title: title, email, avatar_url: avatarUrl } });
    pushToast("Profile DP synced to Workspace Header & Sidebar!", "success");
  };

  const handleUploadAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
        pushToast("Loaded image into DP preview — click Apply DP to save.", "info");
      }
    };
    reader.readAsDataURL(file);
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateFirebaseDisplayProfile(name);
    } catch {
      // non-fatal when not signed into Firebase
    }
    await updateState({ profile_json: { name, role_title: title, email, avatar_url: avatarUrl } });
    pushToast("Operator profile saved & synced", "success");
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
        <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-headline-sm">AI DP Portrait Generator</h2>
              <p className="text-xs text-slate-400">Synthesize custom 512×512 AI Eco-Architect avatars</p>
            </div>
            <Link to="/badges" className="px-3 py-1 rounded-full bg-amber-warn/15 text-amber-warn font-mono text-xs">
              🔥 {streak.currentStreak}d · {unlockedBadgesCount}/50
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-emerald-green/60 bg-[#050B14] flex items-center justify-center shrink-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Operator Display Picture" className="w-full h-full object-cover" />
              ) : (
                <span className="font-headline text-3xl text-emerald-green">{name.slice(0, 2).toUpperCase()}</span>
              )}
            </div>
            <div className="flex flex-col gap-2 flex-1 text-xs">
              <button
                type="button"
                onClick={handleGenerateAiDp}
                className="px-3.5 py-2 rounded-full bg-gradient-to-r from-emerald-green to-cyan-accent text-on-emerald-green font-label font-semibold"
              >
                Generate AI DP
              </button>
              <button
                type="button"
                onClick={() => void handleApplyAvatar()}
                disabled={!avatarUrl}
                className="px-3.5 py-2 rounded-full border border-emerald-green/50 text-emerald-green font-label disabled:opacity-40"
              >
                Apply to Profile & Header
              </button>
              <div className="flex gap-2">
                {avatarUrl && (
                  <a
                    href={avatarUrl}
                    download="ecosync-ai-dp.png"
                    className="flex-1 text-center px-2.5 py-1.5 rounded-full border border-slate-700 text-slate-300 hover:border-cyan-accent"
                  >
                    Save PNG
                  </a>
                )}
                <label className="flex-1 text-center px-2.5 py-1.5 rounded-full border border-slate-700 text-slate-300 cursor-pointer hover:border-emerald-green">
                  Upload Photo
                  <input type="file" accept="image/*" onChange={handleUploadAvatar} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          <label className="flex flex-col gap-1 text-xs">
            <span>AI Style Prompt</span>
            <input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-slate-700 px-3 py-2"
            />
          </label>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <select
              value={aiStyle}
              onChange={(e) => setAiStyle(e.target.value as AvatarStyle)}
              className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-slate-700 px-3 py-2"
            >
              <option value="cyber-architect">Cyber Solar Architect</option>
              <option value="bio-circuit">Neon Bio-Circuit</option>
              <option value="orbital-halo">Orbital Halo</option>
              <option value="prism-emerald">Prism Emerald</option>
              <option value="solar-nexus">Solar Nexus</option>
            </select>
            <div className="flex items-center justify-around rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-slate-700 px-2">
              {["#10D99A", "#00D9FF", "#397BFF", "#9466FF", "#FFB547"].map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Accent ${c}`}
                  onClick={() => setAiColor(c)}
                  className={`w-5 h-5 rounded-full border-2 ${aiColor === c ? "border-white scale-110" : "border-transparent"}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant text-xs">
            <a href={socialProfileLinks.linkedinPost} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-full bg-[#0A66C2] text-white">
              Share to LinkedIn
            </a>
            <a href={socialProfileLinks.whatsapp} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-full bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/40">
              WhatsApp
            </a>
            <Link to="/badges" className="px-3 py-1.5 rounded-full border border-cyan-accent/40 text-cyan-accent">
              View 50 Badges & Certs →
            </Link>
          </div>
        </div>

        <form onSubmit={saveProfile} className="lg:col-span-7 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="font-headline text-headline-sm">Firebase & Vercel Operator Account</h2>
              <p className="font-mono text-[11px] text-slate-400">
                Firebase Project: {activeFirebaseProjectId || "Unconfigured"} · {firebaseReady ? "Vercel Client Ready" : "Missing Env"}
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full font-label text-label-sm ${authenticated ? "bg-emerald-green/15 text-emerald-green" : "bg-sky-blue/15 text-sky-blue"}`}>
              {firebaseUser ? `Firebase Auth (${firebaseUser.provider})` : authenticated ? `Authenticated (${user?.role || "operator"})` : "Demo Guest Mode"}
            </span>
          </div>

          {authenticated && user && (
            <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-emerald-green/30 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-slate-300">
                Signed in as <strong className="text-emerald-green">{user.full_name}</strong> · UID: {user.id.slice(0, 14)}
              </span>
              {firebaseUser && !firebaseUser.emailVerified && (
                <button
                  type="button"
                  onClick={async () => {
                    await resendFirebaseVerification();
                    pushToast("Sent Firebase verification email!", "success");
                  }}
                  className="px-2.5 py-1 rounded-full bg-amber-warn/20 text-amber-warn"
                >
                  Verify Email
                </button>
              )}
            </div>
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
              Save & Sync Profile
            </button>
            {authenticated ? (
              <Link to="/logout" className="px-5 py-2.5 min-h-[44px] inline-flex items-center rounded-full border border-rose-alert/40 text-rose-alert font-label text-label-md">
                Sign Out
              </Link>
            ) : (
              <>
                <Link to="/login" className="px-5 py-2.5 min-h-[44px] inline-flex items-center rounded-full border border-emerald-green/40 text-emerald-green font-label text-label-md">
                  Sign In with Firebase / Google
                </Link>
                <Link to="/register" className="px-5 py-2.5 min-h-[44px] inline-flex items-center rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">
                  Create Account
                </Link>
              </>
            )}
          </div>
        </form>
      </div>

      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-headline text-title-lg">Active Sessions & Device Bindings</h3>
          <button
            type="button"
            onClick={() => refreshAuth()}
            className="px-3 py-1 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
          >
            Refresh
          </button>
        </div>
        {!authenticated ? (
          <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-2xl">Sign in with Firebase Google/Email Auth to persist your operator profile, AI DP, streak shields, 50 badges, and verifiable certificates across Vercel deployments.</p>
            <div className="flex gap-2">
              <Link to="/login" className="px-4 py-2 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-sm">
                Sign In Now
              </Link>
              <Link to="/badges" className="px-4 py-2 rounded-full border border-cyan-accent/40 text-cyan-accent font-label text-label-sm">
                Badges & Streak Hub
              </Link>
            </div>
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-body-sm text-emerald-green font-mono">
            Firebase Client Token Active ({firebaseUser?.email || user?.email}) · Persisted across reloads.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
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
  const { appState, themePreference, setThemePreference, density, toggleDensity, dataSource, language, mode, updateState, setMode, refreshAll, pushToast } = useEcoSync();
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
            <span>Theme Preference</span>
            <select
              value={themePreference}
              onChange={(e) => setThemePreference(e.target.value as "dark" | "light" | "auto")}
              className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2"
            >
              <option value="dark">Dark Telemetry</option>
              <option value="light">Light Daylight</option>
              <option value="auto">Automatic (Follow OS)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Dashboard Density</span>
            <button
              type="button"
              onClick={toggleDensity}
              className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-left capitalize"
            >
              {density} Mode (Click to toggle)
            </button>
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
            <span className="text-label-sm text-emerald-green">EcoSync Nexus v5.0 · Source: {dataSource}</span>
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
