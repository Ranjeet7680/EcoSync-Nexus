<div align="center">

  <a href="https://ecosync-nexus-app.vercel.app">
    <img src="frontend/public/assets/ecosync-logo.png" alt="EcoSync Nexus Logo" width="84" />
  </a>

  <h1>EcoSync Nexus</h1>

  <p>
    <strong>Enterprise IoT &amp; AI-Driven Micro-Energy Optimization Platform</strong>
  </p>

  <p>
    <em>Real-Time Telemetry · Interactive 3D Digital Twin · Bilingual Voice AI Copilot · Microgrid &amp; Tariff Optimization</em>
  </p>

  <p>
    <a href="https://ecosync-nexus-app.vercel.app">
      <img src="https://img.shields.io/badge/Live_Demo-Vercel_Production-10B981?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo on Vercel" />
    </a>
    <a href="https://github.com/Ranjeet7680/EcoSync-Nexus/wiki">
      <img src="https://img.shields.io/badge/Documentation-GitHub_Wiki-0EA5E9?style=for-the-badge&logo=gitbook&logoColor=white" alt="GitHub Wiki" />
    </a>
    <a href="#platform-routes-41-verified">
      <img src="https://img.shields.io/badge/App_Routes-41_Verified-059669?style=for-the-badge" alt="41 Verified App Routes" />
    </a>
    <a href="#verification--qa">
      <img src="https://img.shields.io/badge/Playwright_QA-41%2F41_Passing-22C55E?style=for-the-badge&logo=playwright&logoColor=white" alt="Playwright QA 41/41 Passing" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 18.3" />
    <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.7" />
    <img src="https://img.shields.io/badge/Three.js_%2F_R3F-0.169-000000?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js & React Three Fiber" />
    <img src="https://img.shields.io/badge/Apache_ECharts-5.6-AA344D?style=flat-square&logo=apacheecharts&logoColor=white" alt="Apache ECharts" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/FastAPI-0.111-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI 0.111" />
    <img src="https://img.shields.io/badge/SQLAlchemy-2.0-D71F00?style=flat-square" alt="SQLAlchemy 2.0" />
    <img src="https://img.shields.io/badge/Firebase_Auth-Optional-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase Auth" />
  </p>

  <br />

  <a href="https://ecosync-nexus-app.vercel.app">
    <img src="docs/images/ecosync-banner.jpg" alt="EcoSync Nexus — Intelligent IoT & AI-Driven Micro-Energy Optimization Platform Banner" width="100%" />
  </a>

  <br /><br />

  <p>
    <a href="https://ecosync-nexus-app.vercel.app"><strong>🚀 Launch Live App</strong></a> &nbsp;·&nbsp;
    <a href="https://github.com/Ranjeet7680/EcoSync-Nexus/wiki"><strong>📖 Explore Wiki</strong></a> &nbsp;·&nbsp;
    <a href="#system-architecture"><strong>🏗️ Architecture</strong></a> &nbsp;·&nbsp;
    <a href="#platform-capabilities"><strong>🎛️ Capabilities</strong></a> &nbsp;·&nbsp;
    <a href="#quick-start"><strong>⚡ Quick Start</strong></a> &nbsp;·&nbsp;
    <a href="#api--realtime-telemetry"><strong>🔌 API Reference</strong></a> &nbsp;·&nbsp;
    <a href="#verification--qa"><strong>🧪 QA &amp; Tests</strong></a>
  </p>

  <sub>Developed by <strong>Nexora Team</strong> · Team Leader: <strong>Ranjeet Kumar</strong> · <em>Intelligent Energy. Connected Everywhere.</em></sub>

</div>

---

> **Explore Instantly — Zero Setup Required:** Visit **[ecosync-nexus-app.vercel.app](https://ecosync-nexus-app.vercel.app)** and click **Explore Demo** to inspect all 3 live sites (**Neem House**, **Orchid Offices**, **Suryanagar Community**) powered by our deterministic client-side simulation fallback (`staticDemoEngine.ts`) whenever a remote FastAPI server is not attached.

---

## Executive Summary

**EcoSync Nexus** is a full-stack smart energy operating system engineered to unify **IoT device orchestration**, **interactive 3D spatial infrastructure digital twins**, **strict physics-based energy balance simulation**, **predictive load & solar forecasting**, and a **bilingual (`EN` / `HI`) voice-enabled Nexus AI copilot**.

| Dimension | What EcoSync Nexus Delivers |
|---|---|
| **Multi-Site Digital Twin** | Switch seamlessly across **Neem House** (Smart Home & Solar), **Orchid Offices** (Commercial Building), and **Suryanagar Community** (Community Microgrid) |
| **Zero-Error Physics** | Enforces strict AC-bus energy conservation ($\Delta = 0.00\text{ kW}$) across Solar PV, Wind, BESS, EV Chargers, and Utility Grid |
| **Cross-Device Voice AI** | Synchronous mobile & desktop `SpeechRecognition`, Web Audio feedback cues, and smart `en-IN` / `en-US` / `hi-IN` speech synthesis |
| **Resilient Dual Runtime** | Runs live against **FastAPI + WebSocket (`/ws/telemetry`) + SQLite/PostgreSQL** or gracefully falls back to offline/static **Local Interactive Sim** |
| **Production Verified** | **41 / 41 routes** verified across desktop (`1440×900`) & mobile (`390×844`) viewports with zero console/page errors and zero horizontal overflow |

---

## Visual Platform Tour

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/qa/welcome_landing_desktop_1280.png" alt="EcoSync Nexus Welcome Landing Page" width="100%" />
      <br />
      <sub><strong>Landing Suite (<code>/welcome</code>)</strong> — 12-section responsive showcase &amp; instant Demo entry</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/qa/desktop_overview_rendered.png" alt="EcoSync Nexus Command Overview" width="100%" />
      <br />
      <sub><strong>Command Overview (<code>/overview</code>)</strong> — 14 KPI cards, customizable grid &amp; live balance bar</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/ecosync-ai-home-twin.jpg" alt="Neem House 3D Digital Twin Concept" width="100%" />
      <br />
      <sub><strong>3D Digital Twin (<code>/digital-twin</code>)</strong> — R3F Three.js models, X-Ray, Thermal &amp; Energy Flows</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/ecosync-ai-nexus-brain.jpg" alt="Nexus AI Voice & Dispatch Copilot" width="100%" />
      <br />
      <sub><strong>Nexus AI &amp; Voice (<code>/nexus-ai</code>)</strong> — Bilingual EN/HI assistant, audio cues &amp; TOU dispatch</sub>
    </td>
  </tr>
</table>

<details>
<summary><strong>More Rendered Captures (3D Day/Night Twin, Live Microgrid &amp; Mobile View)</strong></summary>

<br />

<table>
  <tr>
    <td width="33%" align="center">
      <img src="docs/qa/after_neem_house_twin_day.png" alt="Neem House 3D Twin Day Mode" width="100%" />
      <br />
      <sub><strong>Neem House Twin (Day)</strong></sub>
    </td>
    <td width="33%" align="center">
      <img src="docs/qa/after_neem_house_twin_night.png" alt="Neem House 3D Twin Night Mode" width="100%" />
      <br />
      <sub><strong>Neem House Twin (Night)</strong></sub>
    </td>
    <td width="33%" align="center">
      <img src="docs/qa/microgrid_live_1440.png" alt="Suryanagar Community Microgrid Live" width="100%" />
      <br />
      <sub><strong>Community Microgrid Live</strong></sub>
    </td>
  </tr>
</table>

</details>

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client ["Frontend · React 18 + TypeScript + Vite"]
        UI["41 Responsive Routes\n(Landing · Overview · Twin · Simulators)"]
        R3F["3D Digital Twin\n(React Three Fiber · Three.js · Procedural PBR)"]
        Charts["Apache ECharts 5.6\n(Telemetry · Sankey · Heatmaps · Forecasts)"]
        Voice["Voice & Audio Engine\n(voiceAudioEngine.ts · Web Audio · EN/HI TTS)"]
        Fallback["Static Demo Engine\n(staticDemoEngine.ts · 90-Day JSON)"]
    end

    subgraph Server ["Backend · FastAPI + Python 3.11+"]
        API["REST Routers\n(auth · core · devices · energy · automation_ai · admin_reports)"]
        WS["WebSocket Stream\n(/ws/telemetry · 3s Interval)"]
        Sim["Physics & Forecasting\n(simulation.py · forecasting.py)"]
        DB[("SQLite / PostgreSQL\nSQLAlchemy + Alembic")]
    end

    UI --> R3F & Charts & Voice
    UI -- "REST / JWT Cookie" --> API
    UI -- "Live Stream" --> WS
    UI -. "Offline / Vercel Static Fallback" .-> Fallback
    API --> Sim --> DB
    WS --> Sim
```

### Runtime Modes

| Mode | Trigger | Capabilities |
|---|---|---|
| **Backend Live (`backend-live`)** | FastAPI running (`127.0.0.1:8000` or configured `VITE_API_BASE_URL`) | Full SQLAlchemy persistence, WebSocket `/ws/telemetry` push, PDF/CSV/XLSX export generation, OTP auth & RBAC |
| **Local Interactive Sim (`local-sim`)** | Static deployment (e.g. Vercel without backend) or offline mode | Real-time interactive client simulation via `staticDemoEngine.ts`, stateful device toggles, tariff math & voice AI |
| **Bundled JSON Replay (`bundled-json`)** | Deterministic showcase datasets (`frontend/public/data/demo/`) | Reproducible 90-day telemetry slices for instant evaluation and benchmarking |

---

## Platform Capabilities

### 1. Command Overview & Live Telemetry
- **14 Real-Time KPI Cards** (`/overview`) with animated counters, sparklines, drag-and-drop widget persistence, device energy ranking, peak tariff alerts, and quick automation toggles.
- **High-Resolution Monitoring** (`/monitoring`) with interactive ECharts playback scrubbing, 15m/1h/6h/24h range selectors, phase voltage/frequency telemetry, and instant PNG/CSV export.
- **Deep Energy Analytics** (`/analytics`) featuring Sankey energy flow diagrams, `7×24` consumption heatmaps, room breakdowns, and period-over-period comparisons.

### 2. Interactive 3D Digital Twin (`/digital-twin`)
- **3 Distinct Architectural Scenes**: `SmartHouseMesh.tsx` (Neem House), `OrchidOfficesMesh.tsx` (Orchid Offices), and `CommunityMicrogridMesh.tsx` (Suryanagar Microgrid).
- **Rich Spatial Inspections**: X-Ray cutaway walls with interior rooms/furniture/ceiling fans/server racks/elevator cab, Exploded View, Floor Selector, Underground Cable Trench view, and Thermal Overlay.
- **Dynamic Environment & Flows**: Sky Time-of-Day presets (`night` / `day` / `sunrise` / `sunset`), Weather states (`clear` / `cloudy` / `rain`), blade speed synced to `wind_speed_ms`, animated `EnergyFlowNetwork.tsx` conduit particles (strictly active when flow > `0.05 kW`), Guided Camera Tour, PNG capture, and animated `nxflow` SVG fallback when WebGL is disabled.

### 3. Cross-Device Nexus AI & Voice System (`/nexus-ai` & Global Copilot)
- **Bilingual (`EN` / `HI`) Intelligence**: Grounded in live site telemetry with one-tap approval workflows for EV off-peak shifting and solar-surplus load dispatch.
- **Cross-Device Voice & Sound Engine** ([`voiceAudioEngine.ts`](frontend/src/lib/voiceAudioEngine.ts)):
  - Unlocks Web Audio (`AudioContext`) and `speechSynthesis` on first user gesture for mobile Android Chrome, iOS Safari, and Desktop compatibility.
  - Eliminates concurrent `getUserMedia` hardware mic locking and runs `SpeechRecognition.start()` synchronously inside tap handlers.
  - Synthesizes clean Web Audio cues (`listen_start`, `listen_stop`, `reply_ready`, `confirm`, `error`), selects optimal `en-IN` / `en-US` / `hi-IN` voices, splits speech into 180-character chunks, and runs a 3.5s Chrome pause-bug keepalive.
- **Enhanced Voice Overlay & Viewport Fit**: Full-screen `VoiceModeOverlay` with `Tap to Speak`, one-tap bilingual `quickVoicePrompts`, `Test Audio` diagnostics, and dynamic `100dvh` workspace sizing so the composer remains anchored cleanly in the viewport.

### 4. Phase 11 Interactive Simulators & Optimization Suite
- **What-If Simulator** (`/what-if`): Model tariff, solar, battery capacity, and load shifts before committing changes.
- **Power Outage Simulator** (`/outage-simulator`): Estimate backup runtime and critical-load shedding autonomy under grid failure.
- **Solar ROI Calculator** (`/solar-roi`): Compute capex, payback period, and net 25-year savings.
- **Energy Bill Analyzer** (`/bill-analyzer`): Parse utility bill tiers, peak penalties, and savings opportunities.
- **24h Event Replay** (`/event-replay`) & **3-Minute Guided Tour** (`Start Guided Demo`) for hackathon/executive walkthroughs.

---

## Platform Routes (41 Verified)

<details>
<summary><strong>View Complete Inventory of All 41 Application Routes</strong></summary>

<br />

| Category | Routes | Highlights |
|---|---|---|
| **Public & Auth Suite (11)** | `/`, `/welcome`, `/splash`, `/loading`, `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `/login-success`, `/logout` | 12-section landing page, salted `scrypt` login, 6-digit OTP verification, optional Firebase Google OAuth |
| **Core Monitoring & Analytics (5)** | `/overview`, `/monitoring`, `/analytics`, `/forecast`, `/weather` | 14 KPI cards, live WebSocket telemetry, Sankey + heatmap, irradiance derating |
| **3D Twin & Clean Assets (5)** | `/digital-twin`, `/solar`, `/battery`, `/ev`, `/microgrid` | Interactive R3F 3D twin, inverter telemetry, BESS SoC floor, TOU EV arbitrage (`₹48` savings proof), microgrid balance |
| **AI, Voice & Automation (4)** | `/nexus-ai`, `/optimization`, `/automation`, `/anomalies` | Cross-device EN/HI voice AI, ranked savings queue, drag-and-drop `IF -> CONDITION -> ACTION -> RESULT` builder, rule-based anomaly detector |
| **Simulators & Analysis (5)** | `/what-if`, `/solar-roi`, `/outage-simulator`, `/event-replay`, `/bill-analyzer` | Interactive scenario stress-testing, solar payback, outage autonomy, 24h timeline replay, bill OCR/analysis |
| **Devices & Markets (6)** | `/devices`, `/devices/add`, `/devices/:id`, `/rooms`, `/energy-trading`, `/load-balancing` | Fleet toggles, QR pairing simulation, room assignment, P2P trade matching, feeder peak shaving |
| **Billing, ESG & Admin (9)** | `/bills`, `/tariffs`, `/carbon`, `/goals`, `/reports`, `/notifications`, `/properties`, `/admin`, `/profile`, `/subscription`, `/settings`, `/badges` | Dynamic TOU tariffs, $\text{CO}_2\text{e}$ tracking, PDF/CSV/XLSX exports, RBAC audit log, multi-currency (`USD`/`INR`/`EUR`) |

> Note: `/` and `/welcome` share the landing page component, totaling **41 distinct verified routes** in `App.tsx` and the Playwright QA suite.

</details>

---

## Energy Balance & Forecasting Math

At every simulated step in [`backend/app/simulation.py`](backend/app/simulation.py), EcoSync Nexus enforces strict AC-bus energy conservation without double-counting battery or EV conversion losses:

$$\text{Solar} + \text{Wind} + \text{Grid Import} + \text{Battery Discharge} = \text{Building Load} + \text{Battery Charge} + \text{Grid Export} + \text{Losses}$$

For the default **Neem House (`home`)** demonstration snapshot:
- **Total Supply**: `6.42 kW` Solar PV + `0.00 kW` Wind + `0.00 kW` Battery Discharge + `0.00 kW` Grid Import = **`6.42 kW`**
- **Total Demand / Sinks**: `4.32 kW` Building Load + `2.10 kW` Battery Charge (`78%` SoC) + `0.00 kW` Grid Export = **`6.42 kW`** ($\Delta = 0.00\text{ kW}$)
- **Forecasting & Anomalies** ([`backend/app/forecasting.py`](backend/app/forecasting.py)): Benchmarks **Ridge**, **Random Forest**, **GBM**, and **Seasonal Naive** baselines chronologically with **MAE / RMSE / MAPE** metrics and deterministic anomaly thresholds (such as PV derating when `irradiance >= 550 W/m²` and `solar_kw < 0.25 * peak_solar`).

---

## Quick Start

### Option 1: Windows PowerShell (Recommended Full-Stack)

```powershell
# 1. Create Python venv, install backend & frontend dependencies, and run Alembic migrations
.\setup.ps1

# 2. Launch FastAPI Backend (http://127.0.0.1:8000) & Vite Frontend (http://127.0.0.1:5173)
.\start.ps1
```

### Option 2: Manual Frontend & Backend

```powershell
# Frontend (Node 20+)
cd frontend
npm install
npm run dev

# Backend (Python 3.11+)
cd backend
pip install -r requirements.txt
alembic upgrade head
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Option 3: Docker Compose

```bash
docker compose up --build
```

> **Demo Credentials**: Click **Explore Demo** directly without signing in, or authenticate with `ranjeet.kumar@nexora.energy` / `EcoSync#2026`.

---

## Environment Configuration

Copy [`.env.example`](.env.example) to `.env` (backend) and `frontend/.env.local` (frontend):

| Variable | Scope | Description | Default |
|---|---|---|---|
| `DATABASE_URL` | Backend | SQLite file path or PostgreSQL DSN (`postgresql+psycopg://...`) | `sqlite:///./ecosync_nexus.db` |
| `AUTH_SECRET` | Backend | Signing secret for HMAC-SHA256 session cookies & tokens | `CHANGE_ME_LOCAL_DEV_SECRET` |
| `CORS_ORIGINS` | Backend | Comma-separated allowed frontend origins | `http://localhost:5173,http://127.0.0.1:5173` |
| `LLM_PROVIDER` | Backend | AI adapter (`local` rules engine or external LLM key) | `local` |
| `MQTT_BROKER_URL` | Backend | Optional hardware MQTT broker (disabled in safe demo mode) | *(empty)* |
| `VITE_API_BASE_URL` | Frontend | FastAPI base URL (falls back to `local-sim` if unreachable) | `http://127.0.0.1:8000` |
| `VITE_WS_URL` | Frontend | WebSocket telemetry endpoint (`wss://...` in production) | `ws://127.0.0.1:8000/ws/telemetry` |
| `VITE_FIREBASE_*` | Frontend | Optional Firebase Web SDK config for live Google OAuth sign-in | *(empty)* |

---

## API & Realtime Telemetry

FastAPI serves OpenAPI docs at `http://127.0.0.1:8000/docs` across 6 modular routers plus a WebSocket channel:

| Module | Prefix | Key Capabilities |
|---|---|---|
| `auth.py` | `/api/auth` | `/register`, `/verify-email`, `/resend-otp`, `/login`, `/firebase-exchange`, `/forgot-password`, `/reset-password`, `/me`, `/logout`, `/sessions/{id}/revoke` |
| `core.py` | `/api` | `/health`, `/state`, `/sites`, `/sites/{id}/snapshot`, `/tick`, `/telemetry`, `/analytics`, `/forecast`, `/weather`, `/carbon`, `/scenarios` |
| `devices.py` | `/api` | `/sites/{id}/devices`, `/devices/pair`, `/devices/{id}/toggle`, `/offline`, `/recover`, `/rooms` |
| `energy.py` | `/api` | `/bills`, `/tariffs`, `/ev/plan`, `/ev/approve`, `/solar/surplus`, `/solar/pump/approve`, `/battery`, `/microgrid`, `/trades`, `/load-balancing`, `/goals` |
| `automation_ai.py` | `/api` | `/automation`, `/anomalies`, `/nexus-ai/query`, `/nexus-ai/approve`, `/nexus-ai/dismiss`, `/optimizations` |
| `admin_reports.py` | `/api` | `/reports/preview`, `/reports/export` (PDF/CSV/XLSX), `/notifications`, `/admin/overview`, `/admin/role-check`, `/admin/fleet/recover-all`, `/admin/reset` |
| `main.py` | `WS` | `ws://.../ws/telemetry?site_id=...` pushing live snapshots every `3.0s` |

See the full contract in the **[API & Simulation Wiki](docs/wiki/API-Reference-and-Simulation.md)**.

---

## Deployment & Stale-Chunk Auto-Recovery

- **Vercel Frontend ([`vercel.json`](vercel.json))**: Installs and builds `frontend/dist` (`cd frontend && npm install && npm run build`) with SPA rewrites (`/* -> /index.html`), cache headers for `/assets/` and `/data/`, and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
- **Stale-Chunk Protection ([`App.tsx`](frontend/src/App.tsx) & [`RouteErrorBoundary.tsx`](frontend/src/components/RouteErrorBoundary.tsx))**: When a new Vercel deployment replaces hashed Vite JS chunks while an older browser tab is open, `lazyPage` performs a single `sessionStorage`-guarded (`ecosync-chunk-reload-v1`) automatic reload, and `RouteErrorBoundary` renders a clean **"New App Version Available"** recovery prompt if needed.
- **Backend Hosting**: Deploy `backend/` on Render, Railway, Fly.io, or Cloud Run via `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.

---

## Project Structure

```text
EcoSync-Nexus/
├── backend/
│   ├── alembic/                 # Schema migrations
│   ├── app/
│   │   ├── routers/             # auth, core, devices, energy, automation_ai, admin_reports
│   │   ├── main.py              # FastAPI app + /ws/telemetry WebSocket server
│   │   ├── simulation.py        # Strict AC-bus conservation simulator
│   │   ├── forecasting.py       # Regression/baseline forecasting & anomaly rules
│   │   ├── ai_assistant.py      # Bilingual EN/HI Nexus AI query & dispatch planner
│   │   └── exports.py           # PDF (ReportLab), XLSX (XlsxWriter), CSV generators
│   └── requirements.txt
├── frontend/
│   ├── public/
│   │   ├── assets/              # Brand logo & reference renders
│   │   └── data/demo/           # Static 90-day demo fallback dataset
│   ├── src/
│   │   ├── components/
│   │   │   ├── twin/            # 12 Three.js/R3F 3D twin modules & procedural PBR textures
│   │   │   ├── nexus-ai/        # VoiceModeOverlay & AI interactive widgets
│   │   │   ├── NexusCopilotFloat.tsx
│   │   │   └── RouteErrorBoundary.tsx
│   │   ├── lib/
│   │   │   ├── voiceAudioEngine.ts # Cross-device SpeechRecognition, TTS & Web Audio cues
│   │   │   ├── staticDemoEngine.ts # Serverless offline simulation fallback
│   │   │   └── firebase.ts
│   │   ├── pages/               # 14 modular route page bundles (41 routes)
│   │   └── App.tsx              # Lazy router + stale-chunk auto-recovery
│   └── package.json
├── docs/
│   ├── images/                  # Banner & showcase renders
│   ├── qa/                      # Automated Playwright QA report & captures
│   ├── wiki/                    # Version-controlled mirror of the GitHub Wiki
│   └── design-map.md            # Route & design token traceability matrix
├── tests/
│   ├── test_backend.py          # Pytest backend API, RBAC & physics tests
│   └── e2e_qa.py                # Multi-viewport Playwright suite
├── docker-compose.yml
├── setup.ps1
├── start.ps1
└── vercel.json
```

---

## Verification & QA

```powershell
# Backend API, Auth, RBAC & Energy Conservation Suite
$env:PYTHONPATH="backend"; pytest tests/test_backend.py -v

# Frontend ESLint, TypeScript Build & Production Bundle
cd frontend; npm run lint; npx tsc -b; npm run build

# Playwright End-to-End Multi-Viewport Audit (360px - 1920px)
python tests/e2e_qa.py
```

Latest verified suite metrics:
- `npm run lint` & `npm run build`: **0 errors** (`1737` modules built)
- Playwright Mobile (`390×844` touch viewport): **41 / 41 routes clean, 0 issues**
- Playwright Desktop (`1440×900` viewport): **41 / 41 routes passing, 0 failed**

---

## Documentation & Wiki Index

| Guide | GitHub Wiki | Repo Mirror (`docs/wiki/`) |
|---|---|---|
| **Wiki Home** | [Home](https://github.com/Ranjeet7680/EcoSync-Nexus/wiki) | [`docs/wiki/Home.md`](docs/wiki/Home.md) |
| **System Architecture** | [System Architecture](https://github.com/Ranjeet7680/EcoSync-Nexus/wiki/System-Architecture) | [`docs/wiki/System-Architecture.md`](docs/wiki/System-Architecture.md) |
| **3D Digital Twin & Energy Balance** | [3D Twin & Energy Balance](https://github.com/Ranjeet7680/EcoSync-Nexus/wiki/3D-Digital-Twin-and-Energy-Balance) | [`docs/wiki/3D-Digital-Twin-and-Energy-Balance.md`](docs/wiki/3D-Digital-Twin-and-Energy-Balance.md) |
| **Nexus AI, Voice & Forecasting** | [Nexus AI, Voice & Forecasting](https://github.com/Ranjeet7680/EcoSync-Nexus/wiki/Nexus-AI-Voice-and-Forecasting) | [`docs/wiki/Nexus-AI-Voice-and-Forecasting.md`](docs/wiki/Nexus-AI-Voice-and-Forecasting.md) |
| **API Reference & Simulation** | [API Reference & Simulation](https://github.com/Ranjeet7680/EcoSync-Nexus/wiki/API-Reference-and-Simulation) | [`docs/wiki/API-Reference-and-Simulation.md`](docs/wiki/API-Reference-and-Simulation.md) |
| **Auth & Deployment** | [Authentication & Deployment](https://github.com/Ranjeet7680/EcoSync-Nexus/wiki/Authentication-and-Deployment) | [`docs/wiki/Authentication-and-Deployment.md`](docs/wiki/Authentication-and-Deployment.md) |
| **QA & Verification** | [QA & Verification](https://github.com/Ranjeet7680/EcoSync-Nexus/wiki/QA-and-Verification) | [`docs/wiki/QA-and-Verification.md`](docs/wiki/QA-and-Verification.md) |

---

<div align="center">
  <p><strong>Built with precision by Nexora Team · Led by Ranjeet Kumar</strong></p>
  <p>
    <a href="https://ecosync-nexus-app.vercel.app">Live Deployment</a> ·
    <a href="https://github.com/Ranjeet7680/EcoSync-Nexus/wiki">Wiki</a> ·
    <a href="https://github.com/Ranjeet7680/EcoSync-Nexus">Repository</a>
  </p>
</div>
