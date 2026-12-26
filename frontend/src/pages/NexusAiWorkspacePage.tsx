import React, { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";
import type { DeviceItem, TelemetryPoint } from "../types/api";
import { NexusAIOrb, type OrbState } from "../components/nexus-ai/NexusAIOrb";
import {
  AIResponseChart,
  ActionConfirmationCard,
  StreamingText,
  ThinkingIndicator,
  VoiceModeOverlay,
  VoiceWaveform,
} from "../components/nexus-ai/NexusAiWidgets";
import {
  computeLocalSiteAnswer,
  type ConversationContextMemory,
  type NexusAiStructuredResponse,
} from "../components/nexus-ai/nexusAiEngine";
import {
  createSpeechRecognition,
  playAgentSound,
  speakTextCrossDevice,
  stopAllSpeech,
  unlockAudioAndSpeech,
  type SpeechRecognitionLike,
} from "../lib/voiceAudioEngine";

interface ChatTurn {
  id: string;
  question: string;
  attachmentSummary?: string;
  response?: NexusAiStructuredResponse;
  createdUtc: string;
  feedback?: "up" | "down";
  showTranslated?: boolean;
  showCalcs?: boolean;
  expanded?: boolean;
  decisionStatus?: "approved" | "dismissed";
}

interface ConversationThread {
  id: string;
  siteId: string;
  title: string;
  pinned: boolean;
  updatedUtc: string;
  memory: ConversationContextMemory;
  turns: ChatTurn[];
}

const SMART_SUGGESTIONS = [
  { icon: "payments", title: "Analyze my electricity bill", desc: "Inspect projected monthly total & tariff slabs", query: "Analyze my electricity bill" },
  { icon: "bolt", title: "Find energy-wasting devices", desc: "Rank highest active appliances & daily cost", query: "Find energy-wasting devices" },
  { icon: "auto_awesome", title: "Predict tomorrow's consumption", desc: "Chronological 24h demand & peak forecast", query: "Predict tomorrow's consumption" },
  { icon: "ev_station", title: "Optimize EV charging", desc: "Schedule overnight off-peak charging slots", query: "Schedule EV charging at midnight" },
  { icon: "solar_power", title: "Check solar generation", desc: "Live rooftop PV yield, surplus & export flow", query: "Check solar generation" },
  { icon: "savings", title: "Reduce monthly electricity costs", desc: "Actionable tariff & peak-shaving strategies", query: "How can I reduce monthly electricity costs?" },
  { icon: "rule", title: "Create smart automation", desc: "Set up night energy-saving or pump rules", query: "Create a night energy-saving automation" },
  { icon: "eco", title: "Explain my carbon footprint", desc: "Measure avoided CO2e & grid independence", query: "Explain my carbon footprint" },
];

const PLACEHOLDER_ROTATION = [
  "Ask Nexus AI about electricity bills, solar surplus, or top loads...",
  "Try: 'Mera electricity bill kitna aayega?' or 'Schedule EV charging at midnight'",
  "Try: 'Sabse jyada bijli kaunsa device use kar raha hai?'",
];

function createEmptyThread(siteId: string): ConversationThread {
  return {
    id: `conv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    siteId,
    title: "New Energy Session",
    pinned: false,
    updatedUtc: new Date().toISOString(),
    memory: {},
    turns: [],
  };
}

export const NexusAiWorkspacePage: React.FC = () => {
  const { activeSiteId, activeSite, snapshot, language, setLanguage, dataSource, appState, pushToast, refreshAll } = useEcoSync();
  const { authenticated, user } = useAuth();
  const userKey = user?.id || user?.email || "guest";
  const storageKey = `ecosync-nexus-chats-v5-${userKey}-${activeSiteId}`;

  const devicesQuery = useQuery({
    queryKey: ["devices", activeSiteId],
    queryFn: () => apiFetch<DeviceItem[]>(`/api/sites/${activeSiteId}/devices`),
    enabled: Boolean(activeSiteId),
  });
  const telemetryQuery = useQuery({
    queryKey: ["nexus-tel", activeSiteId],
    queryFn: () => apiFetch<{ points: TelemetryPoint[] }>(`/api/sites/${activeSiteId}/telemetry?range_key=24h`),
    enabled: Boolean(activeSiteId),
  });

  const devices = useMemo(() => (Array.isArray(devicesQuery.data) ? devicesQuery.data : []), [devicesQuery.data]);
  const telemetry = useMemo(() => (Array.isArray(telemetryQuery.data?.points) ? telemetryQuery.data.points : []), [telemetryQuery.data]);

  const [threads, setThreads] = useState<ConversationThread[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
      // ignore
    }
    return [createEmptyThread(activeSiteId)];
  });
  const [activeThreadId, setActiveThreadId] = useState<string>(threads[0]?.id || "");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [insightsOpen, setInsightsOpen] = useState(true);
  const [historySearch, setHistorySearch] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");

  // Load isolated conversations whenever user or site changes (Requirement 07 & 09)
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(saved) && saved.length > 0) {
        setThreads(saved);
        setActiveThreadId(saved[0].id);
        return;
      }
    } catch {
      // ignore
    }
    const fresh = createEmptyThread(activeSiteId);
    setThreads([fresh]);
    setActiveThreadId(fresh.id);
  }, [storageKey, activeSiteId]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(threads));
    } catch {
      // ignore quota errors
    }
  }, [threads, storageKey]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) || threads[0] || createEmptyThread(activeSiteId),
    [threads, activeThreadId, activeSiteId],
  );

  // Composer, Streaming & Orb state
  const [input, setInput] = useState("");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [streamSpeedMs, setStreamSpeedMs] = useState<number>(24);
  const [orbState, setOrbState] = useState<OrbState>("IDLE");
  const [processingLabel, setProcessingLabel] = useState<string | null>(null);
  const [streamingTurnId, setStreamingTurnId] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [attachedFileNote, setAttachedFileNote] = useState<string | null>(null);
  const [quickCmdOpen, setQuickCmdOpen] = useState(false);

  // Voice Input + Audio Amplitude + Voice Mode
  const [listening, setListening] = useState(false);
  const [micAmplitude, setMicAmplitude] = useState(0);
  const [voiceLocale, setVoiceLocale] = useState<"en-IN" | "hi-IN" | "en-US">(language === "hi" ? "hi-IN" : "en-IN");
  const [voiceModeOpen, setVoiceModeOpen] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [speechVolume, setSpeechVolume] = useState(0.95);
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const [speechPaused, setSpeechPaused] = useState(false);
  const [voiceSubtitle, setVoiceSubtitle] = useState("");

  const ampTimerRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const abortGenerationRef = useRef(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const speechSupported = useMemo(() => Boolean(createSpeechRecognition()), []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => setPlaceholderIdx((i) => (i + 1) % PLACEHOLDER_ROTATION.length), 4500);
    return () => window.clearInterval(t);
  }, []);

  // Keyboard shortcuts (Escape = Stop / Cancel Voice; Ctrl+K focuses conversation search)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        // Also let conversation search focus when sidebar is open
        if (searchInputRef.current) {
          searchInputRef.current.focus();
        }
      } else if (e.key === "Escape") {
        abortGenerationRef.current = true;
        setStreamingTurnId(null);
        setProcessingLabel(null);
        if (listening) stopVoiceCapture();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listening]);

  const stopVoiceCapture = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    if (ampTimerRef.current !== null) {
      window.clearInterval(ampTimerRef.current);
      ampTimerRef.current = null;
    }
    setListening(false);
    setMicAmplitude(0);
    setOrbState("IDLE");
  };

  const stopSpeechOutput = () => {
    stopAllSpeech();
    setSpeakingTurnId(null);
    setSpeechPaused(false);
    if (!listening) setOrbState("IDLE");
  };

  useEffect(() => {
    return () => {
      stopVoiceCapture();
      stopSpeechOutput();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const speakResponse = (text: string, turnId: string, langHint?: "en" | "hi") => {
    unlockAudioAndSpeech();
    const ok = speakTextCrossDevice(text, {
      langHint,
      preferredLocale: voiceLocale,
      rate: speechRate,
      volume: speakerEnabled ? speechVolume : 0,
      onStart: () => {
        setSpeakingTurnId(turnId);
        setSpeechPaused(false);
        setOrbState("SPEAKING");
      },
      onEnd: () => {
        setSpeakingTurnId(null);
        setSpeechPaused(false);
        setOrbState("IDLE");
      },
      onError: () => {
        setSpeakingTurnId(null);
        setSpeechPaused(false);
        setOrbState("IDLE");
      },
    });
    if (!ok) {
      pushToast("Text-to-speech is not supported in this browser; text response remains active.", "info");
    }
  };

  const handleTestAgentSound = () => {
    unlockAudioAndSpeech();
    playAgentSound("confirm", speechVolume, speakerEnabled);
    speakResponse(
      language === "hi"
        ? "नमस्ते, नेक्सस एआई वॉइस और साउंड तैयार है।"
        : "Nexus AI voice and sound system is active and ready.",
      "test-sound",
      language,
    );
  };

  const startVoiceCapture = (autoSubmit = false) => {
    unlockAudioAndSpeech();
    if (listening) {
      playAgentSound("listen_stop", speechVolume, speakerEnabled);
      stopVoiceCapture();
      return;
    }

    stopSpeechOutput();
    const rec = createSpeechRecognition();
    if (!rec) {
      playAgentSound("error", speechVolume, speakerEnabled);
      pushToast("Voice recognition is unavailable in this browser. Type below or use Quick Voice prompts.", "info");
      setOrbState("ERROR");
      window.setTimeout(() => setOrbState("IDLE"), 1200);
      return;
    }

    // Start SpeechRecognition synchronously inside the tap handler (required for iOS Safari & Android Chrome)
    rec.lang = voiceLocale;
    rec.interimResults = true;
    rec.continuous = false;
    recognitionRef.current = rec;
    setListening(true);
    setVoiceMuted(false);
    setOrbState("LISTENING");
    playAgentSound("listen_start", speechVolume, speakerEnabled);

    if (ampTimerRef.current !== null) window.clearInterval(ampTimerRef.current);
    ampTimerRef.current = window.setInterval(() => {
      setMicAmplitude(0.25 + Math.random() * 0.55);
    }, 120);

    rec.onspeechstart = () => {
      setMicAmplitude(0.85);
    };

    rec.onresult = (e) => {
      let transcriptText = "";
      let isFinal = false;
      for (let i = 0; i < e.results.length; i++) {
        transcriptText += e.results[i][0]?.transcript || "";
        if (e.results[i].isFinal) isFinal = true;
      }
      if (transcriptText.trim()) {
        setInput(transcriptText);
        setVoiceSubtitle(transcriptText);
        setMicAmplitude(0.92);
        if (isFinal && autoSubmit) {
          stopVoiceCapture();
          void handleSend(transcriptText);
        }
      }
    };

    rec.onerror = (ev) => {
      const code = ev?.error || "error";
      if (code === "not-allowed" || code === "service-not-allowed") {
        pushToast("Microphone permission denied. Please allow mic access in browser settings.", "error");
      } else if (code === "no-speech") {
        pushToast("No speech detected. Tap Mic and speak clearly.", "info");
      } else if (code === "audio-capture") {
        pushToast("No microphone found or another app is using the mic.", "error");
      }
      playAgentSound("error", speechVolume, speakerEnabled);
      stopVoiceCapture();
    };

    rec.onend = () => {
      stopVoiceCapture();
    };

    try {
      rec.start();
    } catch {
      playAgentSound("error", speechVolume, speakerEnabled);
      stopVoiceCapture();
      pushToast("Could not start microphone capture. Tap Mic again.", "info");
    }
  };

  const handleSend = async (overrideText?: string) => {
    unlockAudioAndSpeech();
    const qText = (overrideText ?? input).trim();
    if (!qText || processingLabel) return;
    if (!overrideText) setInput("");
    setQuickCmdOpen(false);
    abortGenerationRef.current = false;

    const turnId = `turn-${Date.now()}`;
    const newTurn: ChatTurn = {
      id: turnId,
      question: qText,
      attachmentSummary: attachedFileNote || undefined,
      createdUtc: new Date().toISOString(),
    };
    setAttachedFileNote(null);

    // Move Welcome Screen -> Conversation Mode cleanly
    setThreads((prev) =>
      prev.map((th) =>
        th.id === activeThread.id
          ? {
              ...th,
              title: th.turns.length === 0 ? qText.slice(0, 36) : th.title,
              updatedUtc: new Date().toISOString(),
              turns: [...th.turns, newTurn],
            }
          : th,
      ),
    );

    setOrbState("PROCESSING");
    setProcessingLabel("Reading energy telemetry...");
    await new Promise((r) => window.setTimeout(r, reducedMotion ? 10 : 220));
    if (abortGenerationRef.current) return;

    setProcessingLabel("Checking connected devices & tariffs...");
    await new Promise((r) => window.setTimeout(r, reducedMotion ? 10 : 220));
    if (abortGenerationRef.current) return;

    const localStructured = computeLocalSiteAnswer({
      question: qText,
      preferredLang: language,
      site: activeSite,
      snapshot,
      devices,
      telemetry,
      memory: activeThread.memory,
      userRole: appState?.active_role === "viewer" ? "viewer" : "admin",
    });

    // Query backend /api/nexus-ai/query if online with external cloud AI (keep rich local structured engine otherwise)
    try {
      const apiRes = await apiFetch<{ answer?: string; engine_mode?: string }>("/api/nexus-ai/query", {
        method: "POST",
        body: JSON.stringify({ site_id: activeSiteId, question: qText, language }),
      });
      if (
        apiRes?.answer &&
        dataSource === "production-api" &&
        apiRes.engine_mode &&
        !apiRes.engine_mode.toLowerCase().includes("local")
      ) {
        localStructured.answer = apiRes.answer;
        localStructured.engineMode = apiRes.engine_mode;
      }
    } catch {
      // keep local rules engine response cleanly
    }

    if (abortGenerationRef.current) return;
    setProcessingLabel(null);
    setOrbState("GENERATING");
    setStreamingTurnId(turnId);
    setVoiceSubtitle(localStructured.answer);

    setThreads((prev) =>
      prev.map((th) =>
        th.id === activeThread.id
          ? {
              ...th,
              memory: localStructured.nextMemory,
              turns: th.turns.map((t) => (t.id === turnId ? { ...t, response: localStructured } : t)),
            }
          : th,
      ),
    );

    playAgentSound("reply_ready", speechVolume, speakerEnabled);
    if ((autoSpeak || voiceModeOpen) && speakerEnabled) {
      speakResponse(localStructured.answer, turnId, localStructured.detectedLang === "hi" ? "hi" : "en");
    }
  };

  const approveActionMut = useMutation({
    mutationFn: async ({
      turnId,
      proposal,
    }: {
      turnId: string;
      proposal: NonNullable<NonNullable<NexusAiStructuredResponse["richPayload"]>["proposal"]>;
    }) => {
      if (appState?.active_role === "viewer") {
        throw new Error("Permission denied: Viewer role cannot mutate device schedules. Switch to Admin role first.");
      }
      await apiFetch("/api/nexus-ai/approve", {
        method: "POST",
        body: JSON.stringify({
          site_id: activeSiteId,
          title: proposal.title,
          action_payload: proposal.actionPayload,
        }),
      });
      const devId = proposal.actionPayload?.device_id;
      if (typeof devId === "string" && devId) {
        await apiFetch(`/api/devices/${devId}/toggle`, { method: "POST" }).catch(() => null);
      }
      return turnId;
    },
    onSuccess: (turnId) => {
      setThreads((prev) =>
        prev.map((th) =>
          th.id === activeThread.id
            ? { ...th, turns: th.turns.map((t) => (t.id === turnId ? { ...t, decisionStatus: "approved" } : t)) }
            : th,
        ),
      );
      setOrbState("SUCCESS");
      playAgentSound("confirm", speechVolume, speakerEnabled);
      refreshAll();
      pushToast("Simulated action confirmed and logged!", "success");
      window.setTimeout(() => setOrbState("IDLE"), 1200);
    },
    onError: (err: Error) => {
      setOrbState("ERROR");
      pushToast(err.message, "error");
    },
  });

  const handleAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      pushToast("Attachment exceeds 5 MB limit.", "error");
      return;
    }
    const valid = [".csv", ".pdf", ".png", ".jpg", ".jpeg", ".json"].some((ext) => f.name.toLowerCase().endsWith(ext));
    if (!valid) {
      pushToast("Unsupported file format. Use CSV, PDF, PNG, JPG, or JSON.", "error");
      return;
    }
    setAttachedFileNote(`${f.name} (${Math.round(f.size / 1024)} KB attached)`);
    pushToast(`Attached ${f.name} to next prompt.`, "info");
  };

  const handleExportThread = () => {
    const lines = activeThread.turns.flatMap((t) => [
      `[${t.createdUtc}] USER: ${t.question}`,
      `NEXUS AI (${t.response?.engineMode || "Local"}): ${t.response?.answer || ""}`,
      "",
    ]);
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `ecosync-nexus-ai-${activeSiteId}.txt`;
    a.click();
    pushToast("Exported conversation transcript (.txt).", "success");
  };

  // Dynamic Proactive Insights synced to current site
  const proactiveInsights = useMemo(() => {
    const list: { title: string; severity: "warn" | "info" | "ok"; detail: string; query: string }[] = [];
    const offlineCnt = devices.filter((d) => d.status === "offline").length;
    const solarSurplus = Math.max(0, (snapshot?.solar_kw ?? 6.42) - (snapshot?.building_load_kw ?? 4.32));
    if (solarSurplus > 1.5) {
      list.push({
        title: "Solar Surplus Ready",
        severity: "ok",
        detail: `${solarSurplus.toFixed(2)} kW excess PV available for water pump or EV charging.`,
        query: "Start the water pump using solar surplus",
      });
    }
    if ((snapshot?.battery_soc_pct ?? 78) < 35) {
      list.push({
        title: "Low Battery Reserve",
        severity: "warn",
        detail: `SoC at ${Math.round(snapshot?.battery_soc_pct ?? 78)}%. Increase reserve before evening peak.`,
        query: "Set battery reserve to 30%",
      });
    }
    if (offlineCnt > 0) {
      list.push({
        title: `${offlineCnt} Offline IoT Node(s)`,
        severity: "warn",
        detail: "Telemetry unavailable until reconnected.",
        query: "Show offline devices",
      });
    }
    list.push({
      title: "Peak Tariff 18:00–22:00 IST",
      severity: "info",
      detail: `Active rate ${snapshot?.currency_symbol || "₹"}${(snapshot?.active_tariff_rate ?? 7).toFixed(2)}/kWh. Shift EV load to save.`,
      query: "Schedule EV charging at midnight",
    });
    return list;
  }, [devices, snapshot]);

  const greetingName = authenticated && user?.full_name ? user.full_name.split(" ")[0] : null;
  const greetingTitle = greetingName ? `Hello, ${greetingName}.` : "Hello there.";
  const filteredThreads = useMemo(
    () =>
      [...threads]
        .filter((t) => !historySearch.trim() || t.title.toLowerCase().includes(historySearch.toLowerCase()))
        .sort((a, b) => Number(b.pinned) - Number(a.pinned)),
    [threads, historySearch],
  );

  const onlineCount = snapshot?.online_devices_count ?? devices.filter((d) => d.status !== "offline").length;
  const isWelcomeMode = activeThread.turns.length === 0;

  return (
    <div className="flex flex-col lg:flex-row gap-3 h-[calc(100dvh-11.5rem)] lg:h-[calc(100dvh-9rem)] min-h-[540px] bg-[#050B14] rounded-xl border border-slate-800/80 overflow-hidden">
      {/* LEFT PANEL: CONVERSATION HISTORY SIDEBAR */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 260, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            aria-label="Conversation history sidebar"
            className="hidden lg:flex shrink-0 flex-col bg-[#0D1728] border-r border-slate-800 p-3 gap-2.5 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => {
                const t = createEmptyThread(activeSiteId);
                setThreads((p) => [t, ...p]);
                setActiveThreadId(t.id);
              }}
              className="w-full py-2 px-3 rounded-full bg-gradient-to-r from-[#10D99A] to-[#00D9FF] text-[#050B14] font-label text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">add_comment</span>
              <span>New Conversation</span>
            </button>

            <input
              ref={searchInputRef}
              type="search"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search site chats (Ctrl+K)..."
              className="rounded-lg bg-[#050B14] border border-slate-700 px-3 py-1.5 text-xs text-[#F5F8FF]"
            />

            <div className="flex-1 overflow-y-auto flex flex-col gap-1.5">
              {filteredThreads.map((th) => (
                <div
                  key={th.id}
                  onClick={() => setActiveThreadId(th.id)}
                  className={`cursor-pointer rounded-lg p-2.5 border text-xs flex flex-col gap-1 ${
                    th.id === activeThread.id
                      ? "bg-[#132137] border-[#10D99A]/50 text-[#F5F8FF]"
                      : "bg-[#050B14]/60 border-slate-800 text-[#94A8C0] hover:border-slate-600"
                  }`}
                >
                  {renamingId === th.id ? (
                    <input
                      autoFocus
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onBlur={() => {
                        setThreads((p) => p.map((x) => (x.id === th.id ? { ...x, title: renameDraft || x.title } : x)));
                        setRenamingId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          setThreads((p) => p.map((x) => (x.id === th.id ? { ...x, title: renameDraft || x.title } : x)));
                          setRenamingId(null);
                        }
                      }}
                      className="bg-[#050B14] border border-cyan-accent rounded px-1.5 py-0.5 text-xs text-white"
                    />
                  ) : (
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-medium">
                        {th.pinned ? "📌 " : ""}
                        {th.title}
                      </span>
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          title="Pin conversation"
                          onClick={() => setThreads((p) => p.map((x) => (x.id === th.id ? { ...x, pinned: !x.pinned } : x)))}
                          className="hover:text-amber-warn text-[11px]"
                        >
                          ★
                        </button>
                        <button
                          type="button"
                          title="Rename"
                          onClick={() => {
                            setRenamingId(th.id);
                            setRenameDraft(th.title);
                          }}
                          className="hover:text-cyan-accent text-[11px]"
                        >
                          ✎
                        </button>
                        <button
                          type="button"
                          title="Delete"
                          onClick={() => {
                            const remaining = threads.filter((x) => x.id !== th.id);
                            const next = remaining.length ? remaining : [createEmptyThread(activeSiteId)];
                            setThreads(next);
                            setActiveThreadId(next[0].id);
                          }}
                          className="hover:text-rose-alert text-[11px]"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  )}
                  <span className="text-[10px] font-mono text-slate-500">{th.turns.length} turns · {activeSite?.name}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-[#94A8C0]">
              <button type="button" onClick={handleExportThread} className="hover:text-emerald-green">
                Export TXT
              </button>
              <button type="button" onClick={() => window.print()} className="hover:text-cyan-accent">
                Print PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  const t = createEmptyThread(activeSiteId);
                  setThreads([t]);
                  setActiveThreadId(t.id);
                  pushToast(`Cleared ${activeSite?.name || activeSiteId} chat history.`, "info");
                }}
                className="hover:text-rose-alert"
              >
                Clear All
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* CENTER PANEL: AI WORKSPACE & STICKY COMPOSER */}
      <div className="flex-1 min-w-0 flex flex-col justify-between relative">
        {/* Top Mode & Voice Toolbar */}
        <div className="px-4 py-2.5 border-b border-slate-800/80 bg-[#0D1728]/70 backdrop-blur-md flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="hidden lg:inline-flex px-2.5 py-1 rounded-full border border-slate-700 text-xs text-[#94A8C0] hover:border-emerald-green"
            >
              {sidebarOpen ? "Hide History" : "History"}
            </button>
            <span className="px-2.5 py-1 rounded-full bg-[#132137] border border-emerald-green/35 text-[11px] font-mono text-emerald-green">
              Mode 1: Local Site Engine · {dataSource}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                unlockAudioAndSpeech();
                setVoiceModeOpen(true);
                if (speechSupported) {
                  startVoiceCapture(true);
                }
              }}
              className="px-3 py-1.5 rounded-full bg-gradient-to-r from-[#00D9FF]/20 to-[#9466FF]/20 border border-[#00D9FF]/50 text-[#00D9FF] font-label hover:brightness-110"
            >
              🎙 Start Voice Mode
            </button>
            <button
              type="button"
              onClick={() => {
                unlockAudioAndSpeech();
                setAutoSpeak((v) => !v);
              }}
              className={`px-2.5 py-1 rounded-full border ${autoSpeak ? "border-emerald-green text-emerald-green bg-emerald-green/10" : "border-slate-700 text-[#94A8C0]"}`}
            >
              Auto-Read: {autoSpeak ? "On" : "Off"}
            </button>
            <button
              type="button"
              onClick={() => setSpeakerEnabled((s) => !s)}
              className={`px-2.5 py-1 rounded-full border ${speakerEnabled ? "border-cyan-accent/50 text-cyan-accent" : "border-slate-700 text-slate-400"}`}
            >
              {speakerEnabled ? "🔊 Sound On" : "🔇 Muted"}
            </button>
            <button
              type="button"
              onClick={handleTestAgentSound}
              className="px-2.5 py-1 rounded-full border border-slate-700 text-[#94A8C0] hover:border-emerald-green hover:text-emerald-green"
            >
              Test Sound
            </button>
            <select
              aria-label="Assistant language mode"
              value={language}
              onChange={(e) => {
                const l = e.target.value as "en" | "hi";
                void setLanguage(l);
                setVoiceLocale(l === "hi" ? "hi-IN" : "en-IN");
              }}
              className="rounded-full bg-[#132137] border border-slate-700 px-2.5 py-1 text-xs text-[#F5F8FF]"
            >
              <option value="en">English / Hinglish</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
            <button
              type="button"
              onClick={() => setInsightsOpen((v) => !v)}
              className="hidden xl:inline-flex px-2.5 py-1 rounded-full border border-slate-700 text-[#94A8C0] hover:border-cyan-accent"
            >
              {insightsOpen ? "Hide Insights" : "Insights"}
            </button>
          </div>
        </div>

        {/* Center Scroll Canvas */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-5 flex flex-col gap-4">
          {isWelcomeMode ? (
            <div className="my-auto flex flex-col items-center text-center gap-3 max-w-4xl mx-auto w-full">
              <NexusAIOrb state={orbState} amplitude={micAmplitude} size={136} reducedMotion={reducedMotion} />

              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                <h2 className="font-headline text-2xl sm:text-4xl text-[#F5F8FF]">
                  {greetingTitle}
                </h2>
                <p className="font-headline text-lg sm:text-xl bg-gradient-to-r from-[#10D99A] to-[#00D9FF] bg-clip-text text-transparent mt-1">
                  How can I optimize your energy today?
                </p>
                <p className="font-mono text-xs text-[#94A8C0] mt-2">
                  Connected to <strong className="text-[#F5F8FF]">{activeSite?.name || activeSiteId}</strong> · {onlineCount} IoT Devices Online · Energy Intelligence Ready
                </p>
              </motion.div>

              {/* 3 Compact Contextual KPIs */}
              <div className="grid grid-cols-3 gap-2.5 w-full max-w-xl">
                <div className="rounded-xl bg-[#0D1728] border border-slate-800 p-3 text-left">
                  <span className="text-[11px] text-[#94A8C0] block">Current Load</span>
                  <span className="font-mono text-sm sm:text-base text-[#00D9FF]">{(snapshot?.building_load_kw ?? 0).toFixed(2)} kW</span>
                </div>
                <div className="rounded-xl bg-[#0D1728] border border-slate-800 p-3 text-left">
                  <span className="text-[11px] text-[#94A8C0] block">Solar Generation</span>
                  <span className="font-mono text-sm sm:text-base text-[#10D99A]">{(snapshot?.solar_kw ?? 0).toFixed(2)} kW</span>
                </div>
                <div className="rounded-xl bg-[#0D1728] border border-slate-800 p-3 text-left">
                  <span className="text-[11px] text-[#94A8C0] block">Battery Status</span>
                  <span className="font-mono text-sm sm:text-base text-[#9466FF]">{Math.round(snapshot?.battery_soc_pct ?? 78)}% SoC</span>
                </div>
              </div>

              {/* 8 Interactive Smart Suggestion Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 w-full text-left">
                {SMART_SUGGESTIONS.map((s) => (
                  <motion.button
                    key={s.title}
                    type="button"
                    whileHover={{ y: -2 }}
                    onClick={() => void handleSend(s.query)}
                    className="rounded-xl bg-[#0D1728] border border-slate-800 hover:border-[#10D99A]/60 p-3 flex flex-col gap-1 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-[#10D99A] shrink-0">{s.icon}</span>
                      <span className="font-title text-xs text-[#F5F8FF]">{s.title}</span>
                    </div>
                    <span className="text-[11px] text-[#94A8C0] line-clamp-2">{s.desc}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5 max-w-3xl mx-auto w-full">
              {activeThread.turns.map((turn) => {
                const res = turn.response;
                const displayAnswer = turn.showTranslated && res ? res.translatedAlternate : res?.answer || "";
                const isStreamingThis = streamingTurnId === turn.id;
                return (
                  <motion.div
                    key={turn.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="flex flex-col gap-3"
                  >
                    {/* User Bubble */}
                    <div className="self-end max-w-[85%] rounded-2xl rounded-tr-sm bg-[#132137] border border-[#00D9FF]/35 px-4 py-2.5 text-sm text-[#F5F8FF]">
                      <p>{turn.question}</p>
                      {turn.attachmentSummary && (
                        <span className="block text-[10px] font-mono text-cyan-accent mt-1">📎 {turn.attachmentSummary}</span>
                      )}
                    </div>

                    {/* Nexus AI Turn */}
                    {res ? (
                      <div className="rounded-2xl rounded-tl-sm bg-[#0D1728] border border-slate-800 p-4 flex flex-col gap-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#10D99A] to-[#00D9FF] text-[#050B14] flex items-center justify-center">
                              <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                            </span>
                            <span className="font-headline text-xs text-[#F5F8FF]">Nexus AI</span>
                            <span className="font-mono text-[10px] text-[#94A8C0]">
                              {res.engineMode} · {activeSite?.name} · {new Date(turn.createdUtc).toLocaleTimeString()}
                            </span>
                          </div>
                          {isStreamingThis && (
                            <button
                              type="button"
                              onClick={() => setStreamingTurnId(null)}
                              className="text-[11px] font-mono text-amber-warn hover:underline"
                            >
                              Skip Animation
                            </button>
                          )}
                        </div>

                        <StreamingText
                          text={displayAnswer}
                          streaming={isStreamingThis && !reducedMotion}
                          speedMs={streamSpeedMs}
                          onComplete={() => {
                            setStreamingTurnId((cur) => (cur === turn.id ? null : cur));
                            setOrbState("IDLE");
                          }}
                        />

                        {/* Structured Summary Metrics Card */}
                        {res.richPayload?.summaryMetrics && (
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 mt-1">
                            {res.richPayload.summaryMetrics.map((m) => (
                              <div key={m.label} className="rounded-lg bg-[#050B14] border border-slate-800 p-2.5">
                                <span className="block text-[10px] text-[#94A8C0]">{m.label}</span>
                                <span className="font-mono text-sm font-semibold" style={{ color: m.accent }}>
                                  {m.value}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Interactive ECharts Visualization */}
                        {res.richPayload && <AIResponseChart payload={res.richPayload} />}

                        {/* Action Confirmation Card */}
                        {res.richPayload?.proposal && (
                          <ActionConfirmationCard
                            proposal={res.richPayload.proposal}
                            status={turn.decisionStatus}
                            onConfirm={() =>
                              approveActionMut.mutate({ turnId: turn.id, proposal: res.richPayload!.proposal! })
                            }
                            onDismiss={() =>
                              setThreads((p) =>
                                p.map((th) =>
                                  th.id === activeThread.id
                                    ? { ...th, turns: th.turns.map((t) => (t.id === turn.id ? { ...t, decisionStatus: "dismissed" } : t)) }
                                    : th,
                                ),
                              )
                            }
                          />
                        )}

                        {/* Action Toolbar & Voice Playback */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-[11px] text-[#94A8C0]">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                speakingTurnId === turn.id
                                  ? stopSpeechOutput()
                                  : speakResponse(displayAnswer, turn.id, res.detectedLang === "hi" ? "hi" : "en")
                              }
                              className="px-2 py-1 rounded bg-[#132137] hover:text-cyan-accent"
                            >
                              {speakingTurnId === turn.id ? "⏹ Stop Voice" : "🔊 Read Aloud"}
                            </button>
                            {speakingTurnId === turn.id && "speechSynthesis" in window && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (speechPaused) {
                                    window.speechSynthesis.resume();
                                    setSpeechPaused(false);
                                  } else {
                                    window.speechSynthesis.pause();
                                    setSpeechPaused(true);
                                  }
                                }}
                                className="px-2 py-1 rounded bg-[#132137] text-amber-warn"
                              >
                                {speechPaused ? "▶ Resume" : "⏸ Pause"}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setThreads((p) =>
                                  p.map((th) =>
                                    th.id === activeThread.id
                                      ? { ...th, turns: th.turns.map((t) => (t.id === turn.id ? { ...t, showTranslated: !t.showTranslated } : t)) }
                                      : th,
                                  ),
                                )
                              }
                              className="px-2 py-1 rounded bg-[#132137] hover:text-emerald-green"
                            >
                              {turn.showTranslated ? "Show Original" : "Translate EN/HI"}
                            </button>
                            <button
                              type="button"
                              onClick={() => void navigator.clipboard?.writeText(displayAnswer).then(() => pushToast("Copied answer!", "success"))}
                              className="px-2 py-1 rounded bg-[#132137] hover:text-white"
                            >
                              Copy
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSend(turn.question)}
                              className="px-2 py-1 rounded bg-[#132137] hover:text-white"
                            >
                              Regenerate
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setThreads((p) =>
                                  p.map((th) =>
                                    th.id === activeThread.id
                                      ? { ...th, turns: th.turns.map((t) => (t.id === turn.id ? { ...t, showCalcs: !t.showCalcs } : t)) }
                                      : th,
                                  ),
                                )
                              }
                              className="px-2 py-1 rounded bg-[#132137] hover:text-purple-accent"
                            >
                              {turn.showCalcs ? "Hide Math" : "Calculation Details"}
                            </button>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label="Helpful"
                              onClick={() =>
                                setThreads((p) =>
                                  p.map((th) =>
                                    th.id === activeThread.id
                                      ? { ...th, turns: th.turns.map((t) => (t.id === turn.id ? { ...t, feedback: "up" } : t)) }
                                      : th,
                                  ),
                                )
                              }
                              className={turn.feedback === "up" ? "text-emerald-green" : "hover:text-emerald-green"}
                            >
                              👍
                            </button>
                            <button
                              type="button"
                              aria-label="Needs improvement"
                              onClick={() =>
                                setThreads((p) =>
                                  p.map((th) =>
                                    th.id === activeThread.id
                                      ? { ...th, turns: th.turns.map((t) => (t.id === turn.id ? { ...t, feedback: "down" } : t)) }
                                      : th,
                                  ),
                                )
                              }
                              className={turn.feedback === "down" ? "text-rose-alert" : "hover:text-rose-alert"}
                            >
                              👎
                            </button>
                          </div>
                        </div>

                        {turn.showCalcs && (
                          <div className="p-2.5 rounded-lg bg-[#050B14] border border-slate-800 font-mono text-[11px] text-[#94A8C0]">
                            {res.calculations.map((c, idx) => (
                              <div key={idx}>• {c}</div>
                            ))}
                          </div>
                        )}

                        {/* Intelligent Follow-ups */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {res.followUpSuggestions.map((f) => (
                            <button
                              key={f}
                              type="button"
                              onClick={() => void handleSend(f)}
                              className="px-2.5 py-1 rounded-full bg-[#132137] border border-slate-700 hover:border-emerald-green text-[11px] text-[#F5F8FF]"
                            >
                              {f}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      processingLabel && <ThinkingIndicator statusText={processingLabel} />
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* STICKY SMART MESSAGE COMPOSER */}
        <div className="p-3 sm:p-4 border-t border-slate-800/80 bg-[#0D1728]/90 backdrop-blur-md">
          {attachedFileNote && (
            <div className="mb-2 px-3 py-1 rounded-full bg-cyan-accent/15 border border-cyan-accent/40 text-xs text-cyan-accent inline-flex items-center gap-2">
              <span>📎 {attachedFileNote}</span>
              <button type="button" onClick={() => setAttachedFileNote(null)}>✕</button>
            </div>
          )}
          {quickCmdOpen && (
            <div className="mb-2 p-2 rounded-xl bg-[#050B14] border border-slate-700 flex flex-wrap gap-1.5 text-xs">
              {["/bill", "/top-devices", "/solar", "/ev", "/battery 30%", "/offline"].map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => {
                    const map: Record<string, string> = {
                      "/bill": "Analyze my electricity bill",
                      "/top-devices": "Find energy-wasting devices",
                      "/solar": "Check solar generation",
                      "/ev": "Schedule EV charging at midnight",
                      "/battery 30%": "Set battery reserve to 30%",
                      "/offline": "Show offline devices",
                    };
                    setQuickCmdOpen(false);
                    void handleSend(map[cmd]);
                  }}
                  className="px-2.5 py-1 rounded-full bg-[#132137] text-emerald-green font-mono"
                >
                  {cmd}
                </button>
              ))}
            </div>
          )}
          <div className="rounded-2xl bg-[#050B14] border border-slate-700 focus-within:border-[#10D99A] p-2 flex flex-col gap-2">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder={PLACEHOLDER_ROTATION[placeholderIdx]}
              className="w-full bg-transparent px-2.5 py-1 text-sm text-[#F5F8FF] resize-none focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void startVoiceCapture(false)}
                  aria-label="Voice input microphone"
                  className={`px-2.5 py-1.5 rounded-full text-xs border flex items-center gap-1 ${
                    listening ? "bg-cyan-accent/20 border-cyan-accent text-cyan-accent" : "border-slate-700 text-[#94A8C0]"
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">mic</span>
                  <span>{listening ? "Listening..." : "Mic"}</span>
                </button>
                {listening && <VoiceWaveform amplitude={micAmplitude} active={listening} />}
                <label className="px-2.5 py-1.5 rounded-full border border-slate-700 text-xs text-[#94A8C0] cursor-pointer hover:text-cyan-accent">
                  📎 Attach
                  <input type="file" accept=".csv,.pdf,.png,.jpg,.jpeg,.json" onChange={handleAttachment} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => setQuickCmdOpen((v) => !v)}
                  className="px-2.5 py-1.5 rounded-full border border-slate-700 text-xs font-mono text-[#94A8C0] hover:text-emerald-green"
                >
                  / Commands
                </button>
                <button
                  type="button"
                  onClick={() => setStreamSpeedMs((s) => (s === 24 ? 10 : 24))}
                  className="hidden sm:inline-flex px-2.5 py-1.5 rounded-full border border-slate-700 text-[11px] font-mono text-[#94A8C0]"
                >
                  {streamSpeedMs === 10 ? "Speed: 2x" : "Speed: 1x"}
                </button>
              </div>

              <div className="flex items-center gap-2">
                {(streamingTurnId || processingLabel) && (
                  <button
                    type="button"
                    onClick={() => {
                      abortGenerationRef.current = true;
                      setStreamingTurnId(null);
                      setProcessingLabel(null);
                      setOrbState("PAUSED");
                    }}
                    className="px-3 py-1.5 rounded-full bg-rose-alert/20 text-rose-alert border border-rose-alert/40 text-xs"
                  >
                    Stop
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleSend()}
                  disabled={!input.trim() || Boolean(processingLabel)}
                  className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#10D99A] to-[#00D9FF] text-[#050B14] font-label text-xs font-semibold disabled:opacity-40"
                >
                  Send →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: PROACTIVE ENERGY INSIGHTS & SITE CONTEXT */}
      <AnimatePresence initial={false}>
        {insightsOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 270, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            aria-label="Site context and proactive insights"
            className="hidden xl:flex shrink-0 flex-col bg-[#0D1728] border-l border-slate-800 p-3.5 gap-3 overflow-y-auto"
          >
            <div>
              <span className="font-mono text-[10px] uppercase text-[#00D9FF]">Live Site Context</span>
              <h3 className="font-headline text-sm text-[#F5F8FF]">{activeSite?.name || activeSiteId}</h3>
              <p className="text-[11px] text-[#94A8C0]">
                {onlineCount}/{devices.length || 16} Online · {Math.round(snapshot?.grid_independence_pct ?? 84)}% Independent
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#050B14] border border-slate-800 flex flex-col gap-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#94A8C0]">Speech Speed</span>
                <span className="font-mono text-emerald-green">{speechRate.toFixed(1)}x</span>
              </div>
              <input type="range" min={0.7} max={1.5} step={0.1} value={speechRate} onChange={(e) => setSpeechRate(Number(e.target.value))} className="accent-[#10D99A]" />
              <div className="flex justify-between">
                <span className="text-[#94A8C0]">Speech Volume</span>
                <span className="font-mono text-cyan-accent">{Math.round(speechVolume * 100)}%</span>
              </div>
              <input type="range" min={0} max={1} step={0.1} value={speechVolume} onChange={(e) => setSpeechVolume(Number(e.target.value))} className="accent-[#00D9FF]" />
              <button
                type="button"
                onClick={handleTestAgentSound}
                className="mt-1 w-full py-1.5 rounded-full border border-cyan-accent/45 text-cyan-accent hover:bg-cyan-accent/15 font-label text-[11px] transition-colors"
              >
                🔊 Test Voice & Sound
              </button>
            </div>

            <span className="font-mono text-[10px] uppercase text-emerald-green">Proactive Insights</span>
            <div className="flex flex-col gap-2">
              {proactiveInsights.map((ins) => (
                <div
                  key={ins.title}
                  className="rounded-xl bg-[#050B14] border border-slate-800 p-3 flex flex-col gap-1.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-semibold ${ins.severity === "warn" ? "text-amber-warn" : ins.severity === "ok" ? "text-emerald-green" : "text-cyan-accent"}`}>
                      {ins.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#94A8C0]">{ins.detail}</p>
                  <button
                    type="button"
                    onClick={() => void handleSend(ins.query)}
                    className="self-start text-[11px] font-label text-emerald-green hover:underline"
                  >
                    Ask AI to Resolve →
                  </button>
                </div>
              ))}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* FULLSCREEN VOICE MODE OVERLAY */}
      <VoiceModeOverlay
        open={voiceModeOpen}
        siteName={activeSite?.name || activeSiteId}
        language={language}
        orbState={orbState}
        amplitude={micAmplitude}
        subtitle={voiceSubtitle}
        muted={voiceMuted}
        speakerEnabled={speakerEnabled}
        speechSupported={speechSupported}
        transcript={activeThread.turns.flatMap((t) => [
          { role: "user" as const, text: t.question },
          ...(t.response ? [{ role: "ai" as const, text: t.response.answer }] : []),
        ])}
        onToggleLanguage={() => {
          const next = language === "en" ? "hi" : "en";
          void setLanguage(next);
          setVoiceLocale(next === "hi" ? "hi-IN" : "en-IN");
        }}
        onToggleMute={() => {
          if (listening) {
            setVoiceMuted(true);
            stopVoiceCapture();
          } else {
            setVoiceMuted(false);
            startVoiceCapture(true);
          }
        }}
        onToggleSpeaker={() => setSpeakerEnabled((s) => !s)}
        onTestSound={handleTestAgentSound}
        onQuickAsk={(q) => void handleSend(q)}
        onInterrupt={stopSpeechOutput}
        onClose={() => {
          setVoiceModeOpen(false);
          stopVoiceCapture();
          stopSpeechOutput();
        }}
      />
    </div>
  );
};
