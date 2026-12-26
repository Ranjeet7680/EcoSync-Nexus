# Nexus AI, Cross-Device Voice System & Forecasting

[← Back to Wiki Home](Home.md)

<p align="center">
  <img src="../images/ecosync-ai-nexus-brain.jpg" alt="Nexus AI Dispatch Core" width="100%" />
</p>

Nexus AI serves as both a dedicated workspace (`/nexus-ai`) and an always-available floating copilot (`NexusCopilotFloat.tsx`), offering natural-language energy diagnostics, bilingual (`English` / `Hinglish-Hindi`) voice interaction, synthesized agent audio feedback, and human-approved device/tariff actions.

---

## 1. Cross-Device Voice & Agent Audio Architecture

To ensure reliable voice recognition and sound playback across **Android Chrome**, **iOS Safari**, and **Desktop browsers**, all speech & audio behavior is centralized in `frontend/src/lib/voiceAudioEngine.ts`:

| Component / Function | Problem Solved | Implementation Detail |
|---|---|---|
| **`unlockAudioAndSpeech()`** | Mobile browsers suspend Web Audio & TTS outside direct user gestures | Resumes `AudioContext` with a silent micro-buffer and primes `speechSynthesis` on the user's tap/click |
| **`createSpeechRecognition()`** | Concurrent `getUserMedia` + `SpeechRecognition` locks hardware mics on Android/iOS; async waits break iOS Safari's gesture chain | Removed concurrent `getUserMedia` mic lock; invokes `SpeechRecognition.start()` synchronously inside tap handlers (`startVoiceCapture`, `handleVoice`) |
| **`playAgentSound(cue)`** | Silent transitions leave mobile users unsure when listening starts or replies arrive | Synthesizes crisp Web Audio chimes for `listen_start`, `listen_stop`, `reply_ready`, `confirm`, and `error` |
| **`speakTextCrossDevice()`** | Desktop Chrome pauses utterances past ~15s; voice lists load asynchronously on mobile | Uses `voiceschanged` cache, picks best `en-IN` / `en-US` / `hi-IN` voice, chunks sentences at ≤180 chars, and runs a 3.5s `resume()` keepalive timer |
| **`stopAllSpeech()`** | Overlapping responses when switching pages or tapping prompts | Cancels active synthesis queue and clears keepalive timers cleanly |

### Voice UI & Viewport Ergonomics
- **`NexusAiWorkspacePage.tsx`**: Uses `h-[calc(100dvh-11.5rem)] lg:h-[calc(100dvh-9rem)] min-h-[540px]` with `min-h-0` scroll regions and `NexusAIOrb size={136}` so the bottom chat composer stays anchored inside the viewport on desktop and mobile screens.
- **`VoiceModeOverlay` (`NexusAiWidgets.tsx`)**: Provides a primary `Tap to Speak` / `Stop Listening` button (`min-h-[48px]`), one-tap English & Hindi `quickVoicePrompts`, `Test Audio` diagnostics, `Stop Speech`, and `Sound On` / `Sound Off` controls with `pb-safe` mobile spacing.
- **`NexusCopilotFloat.tsx`**: Includes header speaker mute toggle and per-message `Listen` / `Stop Voice` playback buttons.

---

## 2. Demand Forecasting & Reproducible Anomaly Rules

Implemented in `backend/app/forecasting.py` using historical 15-minute telemetry intervals:

1. **Benchmark Models (`/forecast`)**:
   - **Ridge Regression**
   - **Random Forest (Demo)**
   - **GBM Ensemble (Demo)**
   - **Seasonal Naive Baseline** (same-time-last-week reference)
   - Every model outputs measured **MAE (kW)**, **RMSE (kW)**, **MAPE (%)**, and normalized **Feature Importance** (`Tariff Tier`, `Weekday / Weekend`, `Solar Irradiance`, `Rolling 6h Mean`, `Hour of Day`, `Lag-24h Load`).

2. **Reproducible Anomaly Detection (`/anomalies`)**:
   - Flags feeder spikes and PV inverter derating using explicit auditable conditions (e.g., `irradiance >= 550 W/m² AND solar_kw < 0.25 * peak_solar`, or sustained `power_factor_below_0.88_sustained`) rather than black-box random confidence scores.

---

## 3. Verified End-to-End Optimization Workflows

- **EV Time-of-Use Arbitrage (`/ev`)**: Charging `12 kWh` at `4 kW` before `06:00`:
  - Peak session (`18:00–21:00` @ `₹9/kWh`): **₹108.00**
  - Off-peak window (`22:00–01:00` @ `₹5/kWh`): **₹60.00**
  - **Net verified savings: ₹48.00** (flat-rate tariff correctly reports `₹0.00` savings).
- **Solar Surplus Pump Dispatch (`/solar`)**: With `4.00 kW` solar and `1.50 kW` base load (`2.50 kW` surplus), dispatching a `2.00 kW` water pump leaves **`0.50 kW` grid export** and flips conduit flow telemetry automatically.
- **Financial & Audit Exports (`/reports`)**: Generates downloadable **PDF**, **CSV**, and **XLSX** reports whose totals match live Overview KPIs.
