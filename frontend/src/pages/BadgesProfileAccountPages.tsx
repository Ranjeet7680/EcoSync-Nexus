import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useEcoSync } from "../context/EcoSyncContext";
import {
  BADGE_CATALOG,
  CERTIFICATIONS_CATALOG,
  DAILY_MISSIONS,
  buildSocialShareUrls,
  evaluateAllBadges,
  generateBadgeCardPng,
  generateCertificatePng,
  getIstDateStr,
  loadStreakState,
  saveStreakState,
  type BadgeCategory,
  type BadgeRarity,
  type EvaluatedBadge,
} from "../lib/gamificationEngine";

const CATEGORY_TABS: { id: "all" | BadgeCategory; label: string }[] = [
  { id: "all", label: "All 50 Badges" },
  { id: "solar", label: "Solar Generation (10)" },
  { id: "streak", label: "Daily Streaks (10)" },
  { id: "grid", label: "Grid & Battery (10)" },
  { id: "carbon", label: "Carbon Offset (10)" },
  { id: "ai", label: "AI & Automation (10)" },
];

const RARITY_STYLES: Record<BadgeRarity, string> = {
  Common: "bg-slate-700/60 text-slate-200 border-slate-600",
  Rare: "bg-electric-blue/20 text-cyan-accent border-electric-blue/40",
  Epic: "bg-purple-accent/20 text-purple-accent border-purple-accent/50",
  Legendary: "bg-amber-warn/20 text-amber-warn border-amber-warn/50",
};

export const BadgesPage: React.FC = () => {
  const { user } = useAuth();
  const { snapshot, appState, pushToast } = useEcoSync();
  const userKey = user?.email || user?.id || appState?.profile_json?.email || "demo";
  const displayName = user?.full_name || appState?.profile_json?.name || "Ranjeet Kumar";

  const [streak, setStreak] = useState(() => loadStreakState(userKey));
  const [catFilter, setCatFilter] = useState<"all" | BadgeCategory>("all");
  const [rarityFilter, setRarityFilter] = useState<"all" | BadgeRarity>("all");
  const [onlyUnlocked, setOnlyUnlocked] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedBadge, setSelectedBadge] = useState<EvaluatedBadge | null>(null);

  const todayIst = getIstDateStr();
  const checkedToday = streak.lastCheckInDateIst === todayIst || streak.checkedDates.includes(todayIst);

  const evaluatedBadges = useMemo(
    () =>
      evaluateAllBadges(
        {
          solarKw: snapshot?.solar_kw ?? 6.42,
          streakDays: streak.currentStreak,
          independencePct: snapshot?.grid_independence_pct ?? 84,
          carbonKg: snapshot?.carbon_saved_kg ?? 148,
          aiActions: streak.totalCheckIns + streak.completedMissionIds.length + 2,
        },
        streak.unlockedBadgeIds,
      ),
    [snapshot, streak],
  );

  const unlockedCount = evaluatedBadges.filter((b) => b.unlocked).length;
  const totalXp = streak.xp + unlockedCount * 50;
  const level = Math.max(1, Math.floor(totalXp / 300) + 1);
  const levelPct = Math.round(((totalXp % 300) / 300) * 100);

  const filteredBadges = useMemo(() => {
    return evaluatedBadges.filter((b) => {
      if (catFilter !== "all" && b.category !== catFilter) return false;
      if (rarityFilter !== "all" && b.rarity !== rarityFilter) return false;
      if (onlyUnlocked && !b.unlocked) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!b.title.toLowerCase().includes(q) && !b.description.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [evaluatedBadges, catFilter, rarityFilter, onlyUnlocked, search]);

  const handleDailyCheckIn = () => {
    if (checkedToday) {
      pushToast("Today's IST clean-energy streak is already logged!", "info");
      return;
    }
    const nextStreak = streak.currentStreak + 1;
    const nextState = {
      ...streak,
      currentStreak: nextStreak,
      longestStreak: Math.max(streak.longestStreak, nextStreak),
      totalCheckIns: streak.totalCheckIns + 1,
      xp: streak.xp + 100,
      level: Math.max(1, Math.floor((streak.xp + 100) / 300) + 1),
      streakFreezes: nextStreak % 7 === 0 ? streak.streakFreezes + 1 : streak.streakFreezes,
      lastCheckInDateIst: todayIst,
      checkedDates: Array.from(new Set([...streak.checkedDates, todayIst])).slice(-30),
    };
    setStreak(nextState);
    saveStreakState(userKey, nextState);
    pushToast(`Daily Streak incremented to ${nextStreak} days! (+100 XP)`, "success");
  };

  const handleCompleteMission = (missionId: string, xpReward: number) => {
    if (streak.completedMissionIds.includes(missionId)) return;
    const nextState = {
      ...streak,
      xp: streak.xp + xpReward,
      completedMissionIds: [...streak.completedMissionIds, missionId],
    };
    setStreak(nextState);
    saveStreakState(userKey, nextState);
    pushToast(`Mission claimed (+${xpReward} XP)!`, "success");
  };

  const handleUnlockShowcaseSample = (badgeId: string) => {
    if (streak.unlockedBadgeIds.includes(badgeId)) return;
    const nextState = {
      ...streak,
      xp: streak.xp + 80,
      unlockedBadgeIds: [...streak.unlockedBadgeIds, badgeId],
    };
    setStreak(nextState);
    saveStreakState(userKey, nextState);
    pushToast("Badge unlocked in your EcoSync profile!", "success");
  };

  const handleDownloadBadgePng = (badge: EvaluatedBadge) => {
    const url = generateBadgeCardPng(badge, displayName);
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecosync-badge-${badge.index}-${badge.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
    a.click();
    pushToast(`Downloaded "${badge.title}" PNG card!`, "success");
  };

  const handleDownloadCert = (cert: (typeof CERTIFICATIONS_CATALOG)[number]) => {
    const certCode = `NX-${new Date().getFullYear()}-${cert.id.slice(-4).toUpperCase()}-${userKey.slice(0, 4).toUpperCase()}`;
    const url = generateCertificatePng(cert, displayName, certCode);
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecosync-certificate-${cert.id}.png`;
    a.click();
    pushToast(`Certificate "${cert.title}" PNG downloaded!`, "success");
  };

  const handleCopyShare = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast("Share caption copied to clipboard!", "success");
    } catch {
      pushToast("Clipboard blocked — use direct LinkedIn / WhatsApp buttons.", "info");
    }
  };

  // Last 14 calendar days in IST for visual streak strip
  const last14Days = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 14 }, (_, idx) => {
      const d = new Date(today.getTime() - (13 - idx) * 86400000);
      const iso = getIstDateStr(d);
      return {
        iso,
        dayNum: iso.slice(8, 10),
        done: streak.checkedDates.includes(iso),
        isToday: iso === todayIst,
      };
    });
  }, [streak.checkedDates, todayIst]);

  const activeModalShare = selectedBadge
    ? buildSocialShareUrls({
        title: `Unlocked EcoSync Nexus Badge #${selectedBadge.index}: ${selectedBadge.title}`,
        summary: `${selectedBadge.description} (${selectedBadge.rarity} · +${selectedBadge.xp} XP · ${streak.currentStreak}-day clean energy streak)`,
      })
    : null;

  return (
    <div className="flex flex-col gap-5">
      {/* TOP SECTION: DAILY ECO STACK / STREAK SYSTEM + ACCOUNT LEVEL */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="font-mono text-xs uppercase text-amber-warn">Daily Eco Stack · IST Streak Tracker</span>
              <h2 className="font-headline text-headline-md mt-0.5">
                {streak.currentStreak}-Day Clean Energy Streak 🔥
              </h2>
              <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Longest: {streak.longestStreak} days · Total Check-ins: {streak.totalCheckIns} · Streak Shields: {streak.streakFreezes} 🛡️
              </p>
            </div>
            <button
              type="button"
              onClick={handleDailyCheckIn}
              className={`px-5 py-2.5 rounded-full font-label text-label-md transition-all ${
                checkedToday
                  ? "bg-emerald-green/20 text-emerald-green border border-emerald-green/40"
                  : "bg-emerald-green text-on-emerald-green hover:brightness-110"
              }`}
            >
              {checkedToday ? "✓ Checked In Today (IST)" : "Claim Daily Stack (+100 XP)"}
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {last14Days.map((d) => (
              <div
                key={d.iso}
                title={d.iso}
                className={`h-11 rounded-xl border flex flex-col items-center justify-center gap-0.5 font-mono text-[11px] transition-colors ${
                  d.done
                    ? "bg-emerald-green/18 border-emerald-green/60 text-emerald-green font-bold"
                    : d.isToday
                      ? "bg-amber-warn/15 border-amber-warn/70 text-amber-warn font-semibold"
                      : "bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"
                }`}
              >
                {d.done ? (
                  <span className="text-[11px] leading-none" aria-hidden="true">🔥</span>
                ) : (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${d.isToday ? "bg-amber-warn animate-pulse" : "bg-slate-500/50"}`}
                    aria-hidden="true"
                  />
                )}
                <span className="leading-none">{d.dayNum}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {DAILY_MISSIONS.map((m) => {
              const done = streak.completedMissionIds.includes(m.id);
              return (
                <div
                  key={m.id}
                  className="eco-card p-3.5 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-2.5 text-xs hover:border-cyan-accent/45"
                >
                  <Link to={m.route} className="font-medium text-light-on-surface dark:text-dark-on-surface hover:text-cyan-accent transition-colors">
                    {m.title}
                  </Link>
                  <button
                    type="button"
                    disabled={done}
                    onClick={() => handleCompleteMission(m.id, m.xp)}
                    className={`self-start px-3 py-1.5 rounded-full font-mono text-[11px] font-semibold transition-colors ${
                      done
                        ? "bg-emerald-green/20 border border-emerald-green/40 text-emerald-green"
                        : "bg-cyan-accent/15 border border-cyan-accent/45 text-cyan-accent hover:bg-cyan-accent hover:text-slate-950"
                    }`}
                  >
                    {done ? "✓ Claimed" : `Claim +${m.xp} XP`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Account Level & Milestone Progress */}
        <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-mono text-xs text-cyan-accent">OPERATOR RANK</span>
              <h3 className="font-headline text-headline-md">Level {level} · Grid Strategist</h3>
              <p className="text-xs text-slate-400">{displayName} · {totalXp.toLocaleString()} XP earned</p>
            </div>
            <Link
              to="/profile"
              className="px-3.5 py-1.5 rounded-full border border-emerald-green/40 text-emerald-green text-xs font-label"
            >
              AI DP Studio →
            </Link>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between font-mono text-xs">
              <span>XP to Level {level + 1}</span>
              <span className="text-emerald-green">{levelPct}%</span>
            </div>
            <div className="h-3 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
              <div className="h-full bg-gradient-to-r from-emerald-green to-cyan-accent" style={{ width: `${levelPct}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
              <span className="block font-mono text-lg text-emerald-green">{unlockedCount}/{BADGE_CATALOG.length}</span>
              <span className="text-[11px] text-slate-400">Badges Earned</span>
            </div>
            <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
              <span className="block font-mono text-lg text-amber-warn">{streak.currentStreak}d</span>
              <span className="text-[11px] text-slate-400">Active Streak</span>
            </div>
            <div className="p-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container">
              <span className="block font-mono text-lg text-purple-accent">
                {CERTIFICATIONS_CATALOG.filter((c) => unlockedCount >= c.requiredBadges).length}/{CERTIFICATIONS_CATALOG.length}
              </span>
              <span className="text-[11px] text-slate-400">Certificates</span>
            </div>
          </div>
        </div>
      </section>

      {/* OFFICIAL ECOSYNC NEXUS CERTIFICATIONS & LINKEDIN CREDENTIAL EXPORT */}
      <section className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-headline-sm">Official EcoSync Nexus Certifications</h2>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Earn verified credentials from Nexora Team — export Certificate PNG or add directly to your LinkedIn Profile Licenses & Certifications.
            </p>
          </div>
          <span className="font-mono text-xs text-emerald-green">Verified Issuer: EcoSync Nexus · Nexora Team</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CERTIFICATIONS_CATALOG.map((cert) => {
            const eligible = unlockedCount >= cert.requiredBadges && streak.longestStreak >= cert.requiredStreak;
            const certCode = `NX-${new Date().getFullYear()}-${cert.id.slice(-4).toUpperCase()}-${userKey.slice(0, 4).toUpperCase()}`;
            const shareLinks = buildSocialShareUrls({
              title: `Earned "${cert.title}" from EcoSync Nexus`,
              summary: `${cert.subtitle} · Verified ID: ${certCode}`,
              certName: cert.title,
              certId: certCode,
            });
            return (
              <article
                key={cert.id}
                className="rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col justify-between gap-3"
                style={{ borderColor: eligible ? `${cert.accentColor}66` : undefined }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px]" style={{ color: cert.accentColor }}>
                      Credential ID: {certCode}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-label ${eligible ? "bg-emerald-green/20 text-emerald-green" : "bg-slate-800 text-slate-400"}`}>
                      {eligible ? "Unlocked & Verified" : `Requires ${cert.requiredBadges} badges`}
                    </span>
                  </div>
                  <h3 className="font-headline text-title-lg mt-1">{cert.title}</h3>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">{cert.subtitle}</p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {cert.skills.map((sk) => (
                      <span key={sk} className="px-2 py-0.5 rounded bg-black/20 text-[10px] font-mono text-slate-300">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    type="button"
                    onClick={() => handleDownloadCert(cert)}
                    className="px-3 py-1.5 rounded-full bg-emerald-green text-on-emerald-green text-xs font-label"
                  >
                    Download Certificate PNG
                  </button>
                  {shareLinks.linkedinCertification && (
                    <a
                      href={shareLinks.linkedinCertification}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-full bg-[#0A66C2] text-white text-xs font-label hover:opacity-90"
                    >
                      + Add to LinkedIn
                    </a>
                  )}
                  <a
                    href={shareLinks.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-full bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/40 text-xs font-label"
                  >
                    WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-2.5 py-1.5 rounded-full border border-slate-600 text-xs"
                  >
                    Print PDF
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 50 BADGES SHOWCASE & FILTER BAR */}
      <section className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-headline-sm">50 EcoSync Achievement Badges</h2>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Click any badge to export a high-res PNG card or share directly to LinkedIn, WhatsApp, and social feeds.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 50 badges..."
              className="rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-slate-700 px-3.5 py-1.5 text-xs"
            />
            <select
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as "all" | BadgeRarity)}
              aria-label="Filter badges by rarity"
              className="rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-slate-700 px-3 py-1.5 text-xs"
            >
              <option value="all">All Rarities</option>
              <option value="Common">Common</option>
              <option value="Rare">Rare</option>
              <option value="Epic">Epic</option>
              <option value="Legendary">Legendary</option>
            </select>
            <button
              type="button"
              onClick={() => setOnlyUnlocked((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-xs border ${
                onlyUnlocked ? "bg-emerald-green text-on-emerald-green border-emerald-green" : "border-slate-700"
              }`}
            >
              Unlocked ({unlockedCount})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCatFilter(t.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-label ${
                catFilter === t.id
                  ? "bg-cyan-accent text-slate-950 font-semibold"
                  : "bg-light-surface-container dark:bg-dark-surface-container text-slate-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          {filteredBadges.map((b) => (
            <article
              key={b.id}
              onClick={() => setSelectedBadge(b)}
              className={`cursor-pointer rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-all hover:-translate-y-0.5 ${
                b.unlocked
                  ? "bg-light-surface-container dark:bg-dark-surface-container border-emerald-green/50 shadow-sm"
                  : "bg-light-surface-container/40 dark:bg-dark-surface-container/40 border-light-outline-variant dark:border-dark-outline-variant opacity-80"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${b.color}22`, border: `1px solid ${b.color}` }}
                >
                  <span className="material-symbols-outlined text-[20px]" style={{ color: b.color }}>
                    {b.icon}
                  </span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${RARITY_STYLES[b.rarity]}`}>
                  #{String(b.index).padStart(2, "0")} · {b.rarity}
                </span>
              </div>

              <div>
                <h3 className="font-title text-title-md leading-snug">{b.title}</h3>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 line-clamp-2">
                  {b.description}
                </p>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex justify-between font-mono text-[10px]">
                  <span style={{ color: b.unlocked ? "#10D99A" : "#94A8C0" }}>
                    {b.unlocked ? "✓ Unlocked" : `${b.current} / ${b.target} ${b.unit}`}
                  </span>
                  <span className="text-amber-warn">+{b.xp} XP</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${b.progressPct}%`, backgroundColor: b.color }} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* BADGE DETAIL & SOCIAL SHARE MODAL */}
      {selectedBadge && activeModalShare && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedBadge(null)}
        >
          <div
            className="max-w-lg w-full rounded-2xl bg-[#091321] border border-slate-700 p-6 flex flex-col gap-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: `${selectedBadge.color}22`, border: `2px solid ${selectedBadge.color}` }}
                >
                  <span className="material-symbols-outlined text-[24px]" style={{ color: selectedBadge.color }}>
                    {selectedBadge.icon}
                  </span>
                </div>
                <div>
                  <span className="font-mono text-xs" style={{ color: selectedBadge.color }}>
                    BADGE #{selectedBadge.index}/50 · {selectedBadge.rarity.toUpperCase()}
                  </span>
                  <h3 className="font-headline text-headline-sm text-slate-100">{selectedBadge.title}</h3>
                </div>
              </div>
              <button type="button" onClick={() => setSelectedBadge(null)} className="text-slate-400 hover:text-white">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <p className="text-body-sm text-slate-300">{selectedBadge.description}</p>
            <div className="p-3 rounded-xl bg-[#050B14] border border-slate-800 font-mono text-xs text-slate-300 flex justify-between">
              <span>Recipient: {displayName}</span>
              <span className="text-emerald-green">Reward: +{selectedBadge.xp} XP</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {!selectedBadge.unlocked && (
                <button
                  type="button"
                  onClick={() => handleUnlockShowcaseSample(selectedBadge.id)}
                  className="px-4 py-2 rounded-full bg-amber-warn text-slate-950 font-label text-xs font-semibold"
                >
                  Claim / Unlock Badge
                </button>
              )}
              <button
                type="button"
                onClick={() => handleDownloadBadgePng(selectedBadge)}
                className="px-4 py-2 rounded-full bg-emerald-green text-on-emerald-green font-label text-xs font-semibold"
              >
                Download PNG Card
              </button>
              <a
                href={activeModalShare.linkedinPost}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-full bg-[#0A66C2] text-white font-label text-xs"
              >
                Share on LinkedIn
              </a>
              <a
                href={activeModalShare.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-full bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/40 font-label text-xs"
              >
                WhatsApp
              </a>
              <a
                href={activeModalShare.twitter}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-full bg-slate-800 text-slate-100 border border-slate-600 font-label text-xs"
              >
                Share on X
              </a>
              <button
                type="button"
                onClick={() =>
                  void handleCopyShare(
                    `Unlocked EcoSync Nexus Badge #${selectedBadge.index}: ${selectedBadge.title} (${selectedBadge.rarity}, +${selectedBadge.xp} XP)!`,
                  )
                }
                className="px-4 py-2 rounded-full border border-slate-600 text-slate-200 text-xs"
              >
                Copy Caption
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
