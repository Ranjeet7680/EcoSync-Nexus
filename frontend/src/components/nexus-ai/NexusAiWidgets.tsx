import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import type * as echarts from "echarts";
import { EChartBox } from "../EChartBox";
import { NexusAIOrb, type OrbState } from "./NexusAIOrb";
import { splitGraphemesSafe, type NexusAiStructuredResponse } from "./nexusAiEngine";

/* 1. REAL-TIME VOICE WAVEFORM */
export const VoiceWaveform: React.FC<{ amplitude: number; active: boolean }> = ({ amplitude, active }) => {
  const bars = [0.45, 0.72, 1.0, 0.84, 0.58, 0.92, 0.65, 0.42];
  return (
    <div className="flex items-center gap-1 h-6 px-2" aria-hidden="true">
      {bars.map((mult, idx) => {
        const h = active ? Math.max(4, Math.min(24, 5 + amplitude * 22 * mult)) : 4;
        return (
          <span
            key={idx}
            className="w-1 rounded-full bg-gradient-to-t from-emerald-green to-cyan-accent transition-all duration-100"
            style={{ height: `${h}px` }}
          />
        );
      })}
    </div>
  );
};

/* 2. UNICODE-SAFE STREAMING TEXT */
export const StreamingText: React.FC<{
  text: string;
  streaming: boolean;
  speedMs?: number;
  onComplete?: () => void;
}> = ({ text, streaming, speedMs = 24, onComplete }) => {
  const tokens = useMemo(() => splitGraphemesSafe(text), [text]);
  const [visibleCount, setVisibleCount] = useState(streaming ? 0 : tokens.length);

  useEffect(() => {
    if (!streaming) {
      setVisibleCount(tokens.length);
      return;
    }
    setVisibleCount(1);
    const id = window.setInterval(() => {
      setVisibleCount((prev) => {
        const step = Math.max(1, Math.ceil(tokens.length / 45));
        const next = prev + step;
        if (next >= tokens.length) {
          window.clearInterval(id);
          onComplete?.();
          return tokens.length;
        }
        return next;
      });
    }, speedMs);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, streaming, speedMs]);

  return (
    <p className="font-body text-body-md text-[#F5F8FF] leading-relaxed whitespace-pre-wrap">
      {tokens.slice(0, visibleCount).join("")}
      {streaming && visibleCount < tokens.length && (
        <span className="inline-block w-2 h-4 ml-1 align-middle bg-cyan-accent animate-pulse" />
      )}
    </p>
  );
};

/* 3. THINKING INDICATOR */
export const ThinkingIndicator: React.FC<{ statusText: string }> = ({ statusText }) => (
  <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[#132137] border border-cyan-accent/40 text-xs text-cyan-accent">
    <span className="w-2 h-2 rounded-full bg-emerald-green animate-ping" />
    <span className="font-mono">{statusText}</span>
  </div>
);

/* 4. ECHARTS RESPONSE VISUALIZER */
export const AIResponseChart: React.FC<{
  payload: NonNullable<NexusAiStructuredResponse["richPayload"]>;
}> = ({ payload }) => {
  const option: echarts.EChartsOption | null = useMemo(() => {
    if (payload.topDevices && payload.topDevices.length > 0) {
      return {
        tooltip: { trigger: "axis" },
        grid: { top: 10, right: 20, bottom: 20, left: 118 },
        xAxis: { type: "value", axisLabel: { color: "#94A8C0", formatter: "{value} kW" }, splitLine: { lineStyle: { color: "#1E293B", type: "dashed" } } },
        yAxis: {
          type: "category",
          data: payload.topDevices.map((d) => d.name.slice(0, 16)),
          axisLabel: { color: "#F5F8FF", fontSize: 11 },
        },
        series: [
          {
            type: "bar",
            data: payload.topDevices.map((d) => d.kw),
            itemStyle: { color: "#10D99A", borderRadius: [0, 6, 6, 0] },
          },
        ],
      };
    }
    if (payload.chartSeries && payload.chartSeries.labels.length > 0) {
      const cs = payload.chartSeries;
      return {
        tooltip: { trigger: "axis" },
        legend: { data: [cs.primaryName, ...(cs.secondaryName ? [cs.secondaryName] : [])], textStyle: { color: "#94A8C0", fontSize: 11 } },
        grid: { top: 30, right: 16, bottom: 24, left: 42 },
        xAxis: { type: "category", data: cs.labels, axisLabel: { color: "#94A8C0", fontSize: 10 } },
        yAxis: { type: "value", axisLabel: { color: "#94A8C0", formatter: `{value} ${cs.unit}` }, splitLine: { lineStyle: { color: "#1E293B", type: "dashed" } } },
        series: [
          { name: cs.primaryName, type: "line", smooth: true, data: cs.primary, lineStyle: { color: "#10D99A", width: 2.5 }, areaStyle: { color: "rgba(16,217,154,0.12)" } },
          ...(cs.secondary && cs.secondaryName
            ? [{ name: cs.secondaryName, type: "line" as const, smooth: true, data: cs.secondary, lineStyle: { color: "#00D9FF", width: 2, type: "dashed" as const } }]
            : []),
        ],
      };
    }
    return null;
  }, [payload]);

  if (!option) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="rounded-xl bg-[#050B14] border border-slate-800 p-3 mt-2"
    >
      <EChartBox option={option} className="w-full h-44" ariaLabel="Nexus AI interactive response chart" />
    </motion.div>
  );
};

/* 5. ACTION CONFIRMATION CARD */
export const ActionConfirmationCard: React.FC<{
  proposal: NonNullable<NonNullable<NexusAiStructuredResponse["richPayload"]>["proposal"]>;
  status?: "approved" | "dismissed";
  onConfirm: () => void;
  onDismiss: () => void;
}> = ({ proposal, status, onConfirm, onDismiss }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.98 }}
    animate={{ opacity: 1, scale: 1 }}
    className="mt-2 rounded-xl bg-[#132137] border border-emerald-green/45 p-4 flex flex-col gap-2.5"
  >
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <span className="font-mono text-[10px] uppercase text-cyan-accent">Proposed Simulation Action</span>
        <h4 className="font-headline text-title-md text-[#F5F8FF]">{proposal.title}</h4>
      </div>
      <span className="px-2.5 py-1 rounded-full bg-emerald-green/15 text-emerald-green font-mono text-xs">
        Est. Save {proposal.currency}{proposal.estimatedSavings}
      </span>
    </div>
    <p className="text-xs text-[#94A8C0]">
      {proposal.actionSummary} · {proposal.reason}
    </p>
    <p className="text-[11px] font-mono text-amber-warn">{proposal.safetyNote}</p>
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <button
        type="button"
        disabled={Boolean(status)}
        onClick={onConfirm}
        className="px-4 py-1.5 rounded-full bg-emerald-green text-[#050B14] font-label text-xs font-semibold disabled:opacity-50"
      >
        {status === "approved" ? "✓ Confirmed & Applied" : "Confirm Action"}
      </button>
      <button
        type="button"
        disabled={Boolean(status)}
        onClick={onDismiss}
        className="px-4 py-1.5 rounded-full border border-slate-600 text-slate-300 text-xs disabled:opacity-50"
      >
        {status === "dismissed" ? "Dismissed" : "Cancel"}
      </button>
    </div>
  </motion.div>
);

/* 6. FULLSCREEN NEXUS LIVE VOICE MODE OVERLAY */
export const VoiceModeOverlay: React.FC<{
  open: boolean;
  siteName: string;
  language: "en" | "hi";
  orbState: OrbState;
  amplitude: number;
  subtitle: string;
  muted: boolean;
  speakerEnabled: boolean;
  speechSupported: boolean;
  transcript: { role: "user" | "ai"; text: string }[];
  onToggleLanguage: () => void;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
  onTestSound: () => void;
  onQuickAsk: (q: string) => void;
  onInterrupt: () => void;
  onClose: () => void;
}> = ({
  open,
  siteName,
  language,
  orbState,
  amplitude,
  subtitle,
  muted,
  speakerEnabled,
  speechSupported,
  transcript,
  onToggleLanguage,
  onToggleMute,
  onToggleSpeaker,
  onTestSound,
  onQuickAsk,
  onInterrupt,
  onClose,
}) => {
  const [showTranscript, setShowTranscript] = useState(false);
  if (!open) return null;

  const isListening = orbState === "LISTENING";
  const statusText =
    isListening
      ? language === "hi"
        ? "सुन रहा हूँ... बोलें"
        : "Listening... Speak Now"
      : orbState === "PROCESSING" || orbState === "GENERATING"
        ? language === "hi"
          ? "विश्लेषण कर रहा हूँ..."
          : "Thinking..."
        : orbState === "SPEAKING"
          ? language === "hi"
            ? "बोल रहा हूँ..."
            : "Speaking..."
          : speechSupported
            ? "Tap Mic below to speak"
            : "Voice capture unavailable here — tap a prompt below";

  const quickVoicePrompts =
    language === "hi"
      ? [
          { label: "मेरा बिजली बिल", query: "Mera electricity bill kitna aayega?" },
          { label: "सोलर जनरेशन", query: "Check solar generation" },
          { label: "सबसे ज्यादा लोड", query: "Find energy-wasting devices" },
          { label: "EV चार्जिंग प्लान", query: "Schedule EV charging at midnight" },
        ]
      : [
          { label: "Analyze Bill", query: "Analyze my electricity bill" },
          { label: "Solar Status", query: "Check solar generation" },
          { label: "Top Loads", query: "Find energy-wasting devices" },
          { label: "EV Schedule", query: "Schedule EV charging at midnight" },
        ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-[#050B14]/96 backdrop-blur-xl flex flex-col justify-between p-4 sm:p-6 pb-safe text-[#F5F8FF] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Nexus AI Live Voice Mode"
    >
      <div className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-mono text-xs text-emerald-green uppercase">Nexus AI Live Voice</span>
          <p className="text-xs text-[#94A8C0]">
            Site: <strong className="text-[#F5F8FF]">{siteName}</strong> · {language === "hi" ? "हिन्दी (Hindi)" : "English (India)"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTestSound}
            className="px-3 py-1.5 rounded-full bg-[#132137] border border-cyan-accent/40 text-cyan-accent text-xs font-label"
          >
            🔊 Test Audio
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-full bg-rose-alert/20 text-rose-alert border border-rose-alert/40 text-xs font-label"
          >
            End
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center gap-4 my-auto max-w-2xl mx-auto text-center py-4">
        <NexusAIOrb state={orbState} amplitude={amplitude} size={200} />
        <p className="font-mono text-sm text-cyan-accent">{statusText}</p>
        <p className="font-headline text-base sm:text-xl text-[#F5F8FF] min-h-[3rem] px-2">
          {subtitle || "Ask anything about solar, electricity bills, battery backup, or EV scheduling."}
        </p>

        {/* Primary Tap-to-Speak / Stop Button */}
        <button
          type="button"
          onClick={onToggleMute}
          className={`inline-flex items-center gap-2 px-6 py-3 min-h-[48px] rounded-full font-label text-sm font-semibold transition-all shadow-lg ${
            isListening
              ? "bg-rose-alert text-white shadow-[0_0_24px_rgba(255,82,99,0.4)] animate-pulse"
              : "bg-gradient-to-r from-[#10D99A] to-[#00D9FF] text-[#050B14]"
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {isListening ? "mic_off" : "mic"}
          </span>
          <span>{isListening ? "Stop Listening" : muted ? "Tap to Speak" : "Tap Mic to Speak"}</span>
        </button>

        {/* One-Tap Voice Query Chips (Works on All Browsers & Mobile) */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {quickVoicePrompts.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onQuickAsk(item.query)}
              className="px-3 py-1.5 rounded-full bg-[#132137] border border-slate-700 hover:border-emerald-green text-xs text-slate-200"
            >
              {item.label}
            </button>
          ))}
        </div>

        {showTranscript && (
          <div className="w-full max-h-40 overflow-y-auto rounded-xl bg-[#0D1728] border border-slate-700 p-3 text-left flex flex-col gap-1.5 text-xs">
            {transcript.length === 0 ? (
              <span className="text-slate-400">No transcript entries yet.</span>
            ) : (
              transcript.map((item, i) => (
                <p key={i} className={item.role === "user" ? "text-cyan-accent" : "text-slate-200"}>
                  <strong>{item.role === "user" ? "You:" : "Nexus AI:"}</strong> {item.text}
                </p>
              ))
            )}
          </div>
        )}
      </div>

      <div className="max-w-3xl w-full mx-auto flex flex-wrap items-center justify-center gap-2 pb-2">
        <button
          type="button"
          onClick={onInterrupt}
          className="px-3.5 py-2 min-h-[40px] rounded-full bg-[#132137] border border-slate-700 text-xs"
        >
          Stop Speech
        </button>
        <button
          type="button"
          onClick={onToggleSpeaker}
          className={`px-3.5 py-2 min-h-[40px] rounded-full border text-xs ${speakerEnabled ? "border-cyan-accent text-cyan-accent bg-cyan-accent/10" : "border-slate-700 text-slate-400"}`}
        >
          {speakerEnabled ? "🔊 Sound On" : "🔇 Sound Off"}
        </button>
        <button type="button" onClick={onToggleLanguage} className="px-3.5 py-2 min-h-[40px] rounded-full bg-[#132137] border border-slate-700 text-xs">
          Lang: {language.toUpperCase()}
        </button>
        <button type="button" onClick={() => setShowTranscript((v) => !v)} className="px-3.5 py-2 min-h-[40px] rounded-full bg-[#132137] border border-slate-700 text-xs">
          {showTranscript ? "Hide Log" : "Transcript"}
        </button>
      </div>
    </motion.div>
  );
};
