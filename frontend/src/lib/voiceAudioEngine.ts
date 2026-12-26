import { normalizeSpeechUnits } from "../components/nexus-ai/nexusAiEngine";

export type AgentSoundCue = "listen_start" | "listen_stop" | "reply_ready" | "confirm" | "error";

let sharedAudioCtx: AudioContext | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new Ctor();
  }
  return sharedAudioCtx;
}

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  if (!voicesListenerAttached) {
    voicesListenerAttached = true;
    window.speechSynthesis.addEventListener?.("voiceschanged", () => {
      cachedVoices = window.speechSynthesis.getVoices();
    });
  }
  return cachedVoices;
}

/**
 * Unlocks Web Audio and SpeechSynthesis on iOS Safari, Android Chrome, and Desktop.
 * Must be invoked directly inside a user tap/click handler.
 */
export function unlockAudioAndSpeech(): void {
  try {
    const ctx = getAudioContext();
    if (ctx) {
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      const buffer = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(0);
    }
  } catch {
    // ignore Web Audio unlock failures
  }

  try {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      loadVoices();
      window.speechSynthesis.resume();
    }
  } catch {
    // ignore TTS unlock failures
  }
}

export function playAgentSound(cue: AgentSoundCue, volume = 0.9, enabled = true): void {
  if (!enabled || volume <= 0.01) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    void ctx.resume();
  }

  const now = ctx.currentTime;
  const gainLevel = Math.min(0.22, Math.max(0.03, volume * 0.16));

  const playTone = (freqStart: number, freqEnd: number, startOffset: number, dur: number, type: OscillatorType = "sine") => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now + startOffset);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + startOffset + dur);

    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.linearRampToValueAtTime(gainLevel, now + startOffset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + dur + 0.02);
  };

  try {
    if (cue === "listen_start") {
      playTone(520, 780, 0, 0.11, "sine");
      playTone(780, 980, 0.09, 0.1, "triangle");
    } else if (cue === "listen_stop") {
      playTone(620, 420, 0, 0.1, "sine");
    } else if (cue === "reply_ready") {
      playTone(587.33, 659.25, 0, 0.09, "sine");
      playTone(880, 987.77, 0.07, 0.12, "triangle");
    } else if (cue === "confirm") {
      playTone(523.25, 523.25, 0, 0.08, "sine");
      playTone(659.25, 659.25, 0.07, 0.09, "sine");
      playTone(783.99, 1046.5, 0.14, 0.15, "triangle");
    } else if (cue === "error") {
      playTone(320, 220, 0, 0.12, "sawtooth");
      playTone(220, 180, 0.13, 0.14, "sawtooth");
    }
  } catch {
    // ignore oscillator errors
  }
}

export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives?: number;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onstart?: (() => void) | null;
  onspeechstart?: (() => void) | null;
  onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

export function createSpeechRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
    (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

function pickBestVoice(langCode: string): SpeechSynthesisVoice | null {
  const voices = loadVoices();
  if (!voices.length) return null;
  const norm = langCode.toLowerCase();
  const baseLang = norm.split("-")[0];

  return (
    voices.find((v) => v.lang.toLowerCase() === norm && /natural|google|microsoft|samantha|lekha|neerja/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase() === norm) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(baseLang) && /natural|google|microsoft/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(baseLang)) ||
    voices.find((v) => v.default) ||
    voices[0]
  );
}

function splitSpeechChunks(text: string): string[] {
  const sentences = text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?।])\s+/);
  const chunks: string[] = [];
  let current = "";
  for (const s of sentences) {
    if (!s) continue;
    if ((current + " " + s).trim().length <= 180) {
      current = (current + " " + s).trim();
    } else {
      if (current) chunks.push(current);
      current = s.length <= 180 ? s : s.slice(0, 180);
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text];
}

let keepAliveTimer: number | null = null;
let speechRunToken = 0;

export function stopAllSpeech(): void {
  speechRunToken += 1;
  if (keepAliveTimer !== null) {
    window.clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function speakTextCrossDevice(
  text: string,
  options: {
    langHint?: "en" | "hi";
    preferredLocale?: string;
    rate?: number;
    volume?: number;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  },
): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    options.onError?.();
    return false;
  }

  stopAllSpeech();
  const token = speechRunToken;
  const useHi = options.langHint === "hi" || /[\u0900-\u097F]/.test(text);
  const cleaned = normalizeSpeechUnits(text, useHi ? "hi" : "en");
  const targetLang = useHi ? "hi-IN" : options.preferredLocale || "en-IN";
  const voice = pickBestVoice(targetLang);
  const chunks = splitSpeechChunks(cleaned);

  try {
    window.speechSynthesis.resume();
  } catch {
    // ignore
  }

  let started = false;
  let idx = 0;

  // Guard against Chrome's 15-second pause bug on long utterances
  keepAliveTimer = window.setInterval(() => {
    if (token !== speechRunToken) {
      if (keepAliveTimer !== null) {
        window.clearInterval(keepAliveTimer);
        keepAliveTimer = null;
      }
      return;
    }
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {
      // ignore
    }
  }, 3500);

  const speakNext = () => {
    if (token !== speechRunToken) return;
    if (idx >= chunks.length) {
      if (keepAliveTimer !== null) {
        window.clearInterval(keepAliveTimer);
        keepAliveTimer = null;
      }
      options.onEnd?.();
      return;
    }

    const utt = new SpeechSynthesisUtterance(chunks[idx]);
    utt.lang = voice?.lang || targetLang;
    if (voice) utt.voice = voice;
    utt.rate = Math.min(2, Math.max(0.6, options.rate ?? 1.0));
    utt.volume = Math.min(1, Math.max(0, options.volume ?? 0.95));

    utt.onstart = () => {
      if (token !== speechRunToken) return;
      if (!started) {
        started = true;
        options.onStart?.();
      }
    };
    utt.onend = () => {
      if (token !== speechRunToken) return;
      idx += 1;
      speakNext();
    };
    utt.onerror = () => {
      if (token !== speechRunToken) return;
      if (keepAliveTimer !== null) {
        window.clearInterval(keepAliveTimer);
        keepAliveTimer = null;
      }
      options.onError?.();
    };

    try {
      window.speechSynthesis.speak(utt);
    } catch {
      if (keepAliveTimer !== null) {
        window.clearInterval(keepAliveTimer);
        keepAliveTimer = null;
      }
      options.onError?.();
    }
  };

  speakNext();
  return true;
}
