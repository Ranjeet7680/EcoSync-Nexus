<div align="center">
  <img src="../images/ecosync-banner.jpg" alt="EcoSync Nexus Banner" width="100%" />
  <h1>EcoSync Nexus — Engineering &amp; Product Wiki</h1>
  <p><strong>Intelligent IoT &amp; AI-Driven Micro-Energy Optimization Platform</strong></p>
  <p><em>Developed by Nexora Team · Team Leader: Ranjeet Kumar · Intelligent Energy. Connected Everywhere.</em></p>
  <p>
    <a href="https://ecosync-nexus-app.vercel.app"><strong>🚀 Live Vercel App</strong></a> &nbsp;·&nbsp;
    <a href="https://github.com/Ranjeet7680/EcoSync-Nexus"><strong>📦 GitHub Repository</strong></a> &nbsp;·&nbsp;
    <a href="System-Architecture.md"><strong>🏗️ System Architecture</strong></a> &nbsp;·&nbsp;
    <a href="API-Reference-and-Simulation.md"><strong>🔌 API Reference</strong></a>
  </p>
</div>

---

## Welcome to the EcoSync Nexus Wiki

**EcoSync Nexus** unifies real-time smart-meter telemetry, interactive 3D spatial infrastructure twins, strict AC-bus energy conservation physics, predictive regression forecasting, and a cross-device bilingual (`EN` / `HI`) voice AI assistant across **three live site profiles**:

1. **Neem House (`home`)** — Two-storey smart home with rooftop monocrystalline PV, LiFePO4 battery bank, EV fast charger, and wind micro-generation.
2. **Orchid Offices (`office`)** — Multi-floor commercial office tower with HVAC zones, server rack cooling, elevator cab loads, and demand tariff management.
3. **Suryanagar Community (`microgrid`)** — Multi-prosumer community microgrid with peer-to-peer energy trading, feeder load balancing, and islanding reserve controls.

> **Instant Zero-Backend Demo:** Open **[ecosync-nexus-app.vercel.app](https://ecosync-nexus-app.vercel.app)** and choose **Explore Demo** to run the full 41-route experience via `staticDemoEngine.ts` and deterministic 90-day datasets even without a hosted Python backend.

---

## Visual Showcase

<table>
  <tr>
    <td width="33%" align="center">
      <img src="../images/ecosync-ai-home-twin.jpg" alt="Neem House 3D Digital Twin" width="100%" />
      <br />
      <sub><strong>1. Interactive 3D Digital Twin</strong><br/>Solar, BESS, Wind, EV &amp; animated conduit flows</sub>
    </td>
    <td width="33%" align="center">
      <img src="../images/ecosync-ai-command-hub.jpg" alt="Multi-Environment Command Overview" width="100%" />
      <br />
      <sub><strong>2. Command Center Telemetry</strong><br/>41 responsive routes across desktop &amp; mobile</sub>
    </td>
    <td width="33%" align="center">
      <img src="../images/ecosync-ai-nexus-brain.jpg" alt="Nexus AI Voice Copilot" width="100%" />
      <br />
      <sub><strong>3. Bilingual Voice AI Copilot</strong><br/>Cross-device EN/HI speech + human-approved dispatch</sub>
    </td>
  </tr>
</table>

---

## Wiki Directory

| Page | Summary |
|---|---|
| **[System Architecture](System-Architecture.md)** | End-to-end topology, React 18 + R3F frontend, FastAPI + WebSocket backend, dual runtime modes, and directory map |
| **[3D Digital Twin & Energy Balance](3D-Digital-Twin-and-Energy-Balance.md)** | All 12 `twin/` modules, procedural PBR textures, wind/electric animations, Day/Night/Weather controls, and AC-bus conservation proof |
| **[Nexus AI, Voice & Forecasting](Nexus-AI-Voice-and-Forecasting.md)** | `voiceAudioEngine.ts` mobile/desktop voice & sound architecture, regression models (`Ridge`/`RF`/`GBM`), anomaly rules & TOU workflows |
| **[API Reference & Simulation](API-Reference-and-Simulation.md)** | Complete REST endpoint catalog across 6 FastAPI routers, `/ws/telemetry` WebSocket stream, FX rates & 41-route map |
| **[Authentication & Deployment](Authentication-and-Deployment.md)** | Salted `scrypt` + 6-digit OTP + Firebase OAuth, Windows PowerShell startup, Docker Compose, Vercel hosting & stale-chunk recovery |
| **[QA & Verification](QA-and-Verification.md)** | Backend `pytest` suite, ESLint/TypeScript checks, and 41/41 multi-viewport Playwright audit (`390×844` & `1440×900`) |
