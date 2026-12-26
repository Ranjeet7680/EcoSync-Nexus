import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";
import {
  createSpeechRecognition,
  playAgentSound,
  speakTextCrossDevice,
  stopAllSpeech,
  unlockAudioAndSpeech,
} from "../lib/voiceAudioEngine";

interface CopilotReply {
  answer: string;
  engine_mode: string;
  proposal?: {
    title: string;
    schedule_summary: string;
    cost_assumptions: string;
    estimated_savings: number;
    currency: string;
    action_payload: Record<string, unknown>;
  } | null;
}

export const NexusCopilotFloat: React.FC = () => {
  const { activeSiteId, activeSite, language, setLanguage, pushToast, refreshAll } = useEcoSync();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [history, setHistory] = useState<{ q: string; res: CopilotReply }[]>([]);
  const [confirmed, setConfirmed] = useState<Record<number, "approved" | "dismissed">>({});
  const navigate = useNavigate();
  const location = useLocation();

  const askMut = useMutation({
    mutationFn: async (qText: string) => {
      unlockAudioAndSpeech();
      if (qText.toLowerCase().includes("outage") || qText.toLowerCase().includes("blackout")) {
        return {
          answer: `Opening Power Outage Simulator for ${activeSite?.name || activeSiteId}. Grid disconnection and battery backup duration estimates are isolated from physical devices.`,
          engine_mode: "Local Safety Simulation",
          proposal: {
            title: "Launch Outage Backup Simulator",
            schedule_summary: "Isolated grid-failure test",
            cost_assumptions: "No physical switches mutated",
            estimated_savings: 0,
            currency: "₹",
            action_payload: { type: "navigate", route: "/outage-simulator" },
          },
        } satisfies CopilotReply;
      }
      return apiFetch<CopilotReply>("/api/nexus-ai/query", {
        method: "POST",
        body: JSON.stringify({ site_id: activeSiteId, question: qText, language }),
      });
    },
    onSuccess: (res, qText) => {
      setHistory((prev) => {
        const nextIdx = prev.length;
        playAgentSound("reply_ready", 0.85, speakerOn);
        if (speakerOn) {
          speakTextCrossDevice(res.answer, {
            langHint: language,
            preferredLocale: language === "hi" ? "hi-IN" : "en-IN",
            onStart: () => setSpeakingIdx(nextIdx),
            onEnd: () => setSpeakingIdx(null),
            onError: () => setSpeakingIdx(null),
          });
        }
        return [...prev, { q: qText, res }];
      });
      setInput("");
    },
  });

  const handleVoice = () => {
    unlockAudioAndSpeech();
    const rec = createSpeechRecognition();
    if (!rec) {
      playAgentSound("error", 0.85, speakerOn);
      pushToast("Voice recognition is not supported in this browser.", "info");
      return;
    }
    stopAllSpeech();
    rec.lang = language === "hi" ? "hi-IN" : "en-IN";
    rec.interimResults = false;
    rec.continuous = false;
    setListening(true);
    playAgentSound("listen_start", 0.85, speakerOn);
    rec.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript || "";
      if (text) askMut.mutate(text);
    };
    rec.onerror = () => {
      playAgentSound("error", 0.85, speakerOn);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const applyProposal = async (idx: number, prop: NonNullable<CopilotReply["proposal"]>) => {
    if (prop.action_payload?.type === "navigate" && typeof prop.action_payload.route === "string") {
      setConfirmed((p) => ({ ...p, [idx]: "approved" }));
      setOpen(false);
      navigate(prop.action_payload.route);
      return;
    }
    await apiFetch("/api/nexus-ai/approve", {
      method: "POST",
      body: JSON.stringify({ site_id: activeSiteId, title: prop.title, action_payload: prop.action_payload }),
    });
    setConfirmed((p) => ({ ...p, [idx]: "approved" }));
    refreshAll();
    pushToast("Nexus AI action confirmed and logged", "success");
  };

  const quickChips =
    language === "hi"
      ? ["मेरा बिजली बिल कितना आएगा?", "सबसे ज्यादा बिजली कौन सा उपकरण इस्तेमाल कर रहा है?"]
      : ["Why is my electricity bill increasing?", "Which appliance consumes the most energy?", "When should I charge my electric vehicle?", "Simulate a power outage."];

  if (location.pathname === "/nexus-ai") return null;

  return (
    <>
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open Nexus AI Copilot"
        whileHover={{ scale: 1.04, y: -2 }}
        whileTap={{ scale: 0.96 }}
        className="hidden lg:flex fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-full bg-gradient-to-tr from-emerald-green to-cyan-accent text-on-emerald-green font-label text-label-sm font-semibold shadow-[0_10px_28px_rgba(16,217,154,0.28)] ring-1 ring-white/25 items-center gap-2"
      >
        <span className="material-symbols-outlined text-[19px] animate-orb-pulse" aria-hidden="true">auto_awesome</span>
        <span>Nexus AI</span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.aside
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            aria-label="Nexus AI Copilot panel"
            className="fixed bottom-36 lg:bottom-22 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-md rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl flex flex-col overflow-hidden max-h-[72vh]"
          >
            <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2 bg-light-surface-container dark:bg-dark-surface-container">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-cyan-accent">auto_awesome</span>
                <div>
                  <p className="font-headline text-title-md">Nexus AI Copilot</p>
                  <p className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {activeSite?.name || activeSiteId} · Grounded Rules Engine
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    unlockAudioAndSpeech();
                    if (speakerOn) stopAllSpeech();
                    setSpeakerOn((v) => !v);
                  }}
                  aria-label="Toggle agent voice sound"
                  className={`px-2 py-1 rounded-full border font-mono text-[11px] ${speakerOn ? "border-cyan-accent/50 text-cyan-accent" : "border-light-outline-variant dark:border-dark-outline-variant opacity-60"}`}
                >
                  {speakerOn ? "🔊" : "🔇"}
                </button>
                <button
                  type="button"
                  onClick={() => void setLanguage(language === "en" ? "hi" : "en")}
                  className="px-2.5 py-1 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[11px]"
                >
                  {language === "en" ? "EN / हिं" : "हिं / EN"}
                </button>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close Copilot" className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10">
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
              {history.length === 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Ask about bills, top loads, solar surplus, EV timing, or outage simulations:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {quickChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => askMut.mutate(chip)}
                        className="text-left px-3 py-1.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-sm hover:border-emerald-green/60"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {history.map((item, idx) => (
                <div key={idx} className="flex flex-col gap-2">
                  <div className="self-end max-w-[85%] rounded-lg bg-emerald-green/15 border border-emerald-green/30 px-3 py-2 text-body-sm">
                    {item.q}
                  </div>
                  <div className="self-start w-full rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-3 flex flex-col gap-2">
                    <p className="text-body-sm leading-relaxed">{item.res.answer}</p>
                    <button
                      type="button"
                      onClick={() => {
                        unlockAudioAndSpeech();
                        if (speakingIdx === idx) {
                          stopAllSpeech();
                          setSpeakingIdx(null);
                        } else {
                          speakTextCrossDevice(item.res.answer, {
                            langHint: language,
                            onStart: () => setSpeakingIdx(idx),
                            onEnd: () => setSpeakingIdx(null),
                            onError: () => setSpeakingIdx(null),
                          });
                        }
                      }}
                      className="self-start text-[11px] font-mono text-cyan-accent hover:underline"
                    >
                      {speakingIdx === idx ? "⏹ Stop Voice" : "🔊 Listen"}
                    </button>
                    {item.res.proposal && (
                      <div className="p-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-cyan-accent/35 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-title text-label-md">{item.res.proposal.title}</span>
                          {item.res.proposal.estimated_savings > 0 && (
                            <span className="font-mono text-label-sm text-emerald-green">
                              +{item.res.proposal.currency}{item.res.proposal.estimated_savings}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {item.res.proposal.schedule_summary} · {item.res.proposal.cost_assumptions}
                        </p>
                        {confirmed[idx] ? (
                          <span className="font-mono text-[11px] text-emerald-green uppercase">
                            {confirmed[idx]}
                          </span>
                        ) : (
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => void applyProposal(idx, item.res.proposal!)}
                              className="px-3 py-1 rounded-full bg-emerald-green text-on-emerald-green text-label-sm"
                            >
                              Confirm & Apply
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmed((p) => ({ ...p, [idx]: "dismissed" }))}
                              className="px-3 py-1 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-label-sm"
                            >
                              Dismiss
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (input.trim()) askMut.mutate(input.trim());
              }}
              className="p-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-2"
            >
              <button
                type="button"
                onClick={handleVoice}
                aria-label="Voice input"
                className={`w-9 h-9 rounded-full flex items-center justify-center border border-light-outline-variant dark:border-dark-outline-variant ${listening ? "bg-error/20 text-error" : ""}`}
              >
                <span className="material-symbols-outlined text-[18px]">mic</span>
              </button>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={language === "hi" ? "प्रश्न पूछें..." : "Ask Nexus AI..."}
                className="flex-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 text-body-sm"
              />
              <button
                type="submit"
                disabled={askMut.isPending}
                className="px-3.5 py-2 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-sm"
              >
                Send
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};
