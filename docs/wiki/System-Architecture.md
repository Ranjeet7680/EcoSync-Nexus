# System Architecture

[← Back to Wiki Home](Home.md)

EcoSync Nexus is architected as a decoupled, resilient full-stack application pairing a **React 18 + TypeScript** client with a **FastAPI + SQLAlchemy** simulation backend, while remaining 100% interactive on static CDN hosting via an embedded TypeScript simulation engine.

---

## 1. High-Level Topology

```mermaid
flowchart TB
    User["Operator / Judge Browser\n(Desktop 1440px · Mobile 390px)"]

    subgraph Frontend ["Frontend SPA (Vite · React 18.3 · TypeScript 5.7)"]
        Router["App.tsx\n41 Lazy Routes + Stale-Chunk Recovery"]
        Twin["3D Twin Engine\nThree.js 0.169 + @react-three/fiber + Drei"]
        Vis["Visualization Layer\nApache ECharts 5.6 + Framer Motion + GSAP"]
        Voice["Cross-Device Audio Engine\nvoiceAudioEngine.ts (SpeechRecognition · TTS · Web Audio)"]
        Demo["Static Demo Fallback\nstaticDemoEngine.ts + 90-Day JSON"]
    end

    subgraph Backend ["Backend Service (FastAPI 0.111 · Python 3.11+)"]
        Routers["6 REST Routers\nauth · core · devices · energy · automation_ai · admin_reports"]
        WS["WebSocket Broadcaster\n/ws/telemetry (3.0s tick)"]
        Physics["Simulation & AI Core\nsimulation.py · forecasting.py · ai_assistant.py · exports.py"]
        SQL[("SQLAlchemy 2.0 + Alembic\nSQLite / PostgreSQL")]
    end

    User --> Router
    Router --> Twin & Vis & Voice
    Router -- "HTTPS REST + Bearer/Cookie" --> Routers
    Router -- "WSS Live Stream" --> WS
    Router -. "Automatic Fallback on Vercel / Offline" .-> Demo
    Routers --> Physics --> SQL
    WS --> Physics
```

---

## 2. Three Execution Modes

| Mode | Identifier | When Active | Data Source & Behavior |
|---|---|---|---|
| **Backend Live** | `backend-live` | FastAPI reachable via `VITE_API_BASE_URL` | Authoritative SQLAlchemy persistence, 3s WebSocket snapshots, server-enforced RBAC, PDF/XLSX/CSV export |
| **Local Interactive Sim** | `local-sim` | Static host (`ecosync-nexus-app.vercel.app`) or backend offline | Client-side physics simulation (`staticDemoEngine.ts`), interactive device/EV/automation state |
| **Bundled JSON Replay** | `bundled-json` | Deterministic replay mode | Reads pre-generated 90-day datasets from `frontend/public/data/demo/` |

---

## 3. Frontend Architecture (`frontend/src/`)

- **Routing & Resilience (`App.tsx`, `components/RouteErrorBoundary.tsx`)**:
  - 41 routes split across 14 lazy-loaded page bundles inside `<Suspense>` and `<RouteErrorBoundary>`.
  - Built-in single-shot `CHUNK_RELOAD_KEY` recovery handles stale Vite chunk hashes immediately after a Vercel deployment.
- **State & Context (`context/`)**:
  - `AuthContext.tsx` handles local session cookies, guest Demo access, and optional Firebase Google Sign-In (`lib/firebase.ts`).
  - `EcoSyncContext.tsx` manages active site selection (`home`, `office`, `microgrid`), telemetry polling/WebSocket updates, theme (`dark`/`light`/`auto`), currency (`USD`/`INR`/`EUR`), and language (`en`/`hi`).
- **Design System (`DESIGN.md` + Tailwind CSS 3.4)**:
  - Dark-first obsidian surface tokens paired with emerald (`#10B981`), cyan (`#06B6D4`), and tabular monospace telemetry typography (`Space Grotesk`, `Inter`, `Space Mono`).

---

## 4. Backend Architecture (`backend/app/`)

| File / Folder | Responsibility |
|---|---|
| `main.py` | FastAPI initialization, lifespan database seeding, CORS configuration, and `/ws/telemetry` WebSocket endpoint |
| `config.py` | Environment settings (`DATABASE_URL`, `CORS_ORIGINS`, `LLM_PROVIDER`, `MQTT_BROKER_URL`) and deterministic FX rates |
| `simulation.py` | Enforces AC-side supply = sink conservation and calculates voltage, frequency, power factor, and BESS losses |
| `forecasting.py` | Evaluates 15-minute historical series using Ridge, Random Forest, GBM, and Seasonal Naive baselines |
| `ai_assistant.py` | Generates grounded EN/HI energy dispatch plans with human-in-the-loop approval state |
| `auth_service.py` | `scrypt` password hashing, single-use SHA-256 OTP generation (10-minute TTL), HMAC-SHA256 session tokens |
| `exports.py` | Generates PDF (`ReportLab`), XLSX (`XlsxWriter`), and CSV operational reports matching dashboard KPIs |
| `routers/*.py` | Clean separation into `auth`, `core`, `devices`, `energy`, `automation_ai`, and `admin_reports` |
