# EcoSync-Nexus

<p align="center">
  <img src="docs/images/ecosync-banner.jpg" alt="EcoSync Nexus — Intelligent IoT & AI-Driven Micro-Energy Optimization Platform Banner" width="100%" />
</p>

<p align="center">
  <strong>Intelligent IoT &amp; AI-Driven Micro-Energy Optimization Platform</strong><br/>
  <em>Developed by Nexora Team · Team Leader — Ranjeet Kumar · Intelligent Energy. Connected Everywhere.</em>
</p>

<p align="center">
  <a href="https://ecosync-nexus-app.vercel.app"><strong>🚀 Live Vercel Deployment</strong></a> ·
  <a href="https://github.com/Ranjeet7680/EcoSync-Nexus/wiki"><strong>📚 Project Wiki</strong></a> ·
  <a href="#visual-architecture--ai-showcase"><strong>🏙️ 3D Digital Twin</strong></a> ·
  <a href="#quick-start-windows-powershell"><strong>⚡ Quick Start</strong></a> ·
  <a href="#energy-balance--simulation"><strong>🔋 Energy Balance</strong></a>
</p>

---

## Overview

**EcoSync Nexus** is a full-stack smart micro-energy monitoring, 3D Digital Twin visualization, and AI-assisted optimization platform supporting **Neem House (Smart Home & Solar)**, **Orchid Offices (Commercial Building)**, and **Suryanagar Community (Community Microgrid)**.

It pairs a dark-first **React 18 + TypeScript + Tailwind + Apache ECharts + Three.js / React Three Fiber** frontend with a **FastAPI + SQLAlchemy + Alembic + WebSocket** backend and deterministic 90-day SQLite demonstration data (`data/demo/EcoSync_Nexus_Demo.sqlite`). Visitors can sign in (local OTP-verified auth or optional Firebase Google Sign-In) or jump directly into **Explore Demo** (`/overview`) with zero API keys or external hardware.

---

## Visual Architecture & AI Showcase

### 1. Interactive 3D Infrastructure Twin — Neem House
> A two-storey modern Indian smart home rendered with procedural PBR materials, tilted monocrystalline rooftop solar arrays, industrial LiFePO4 BESS cabinets with dynamic SoC LED bars, a 3-blade aerodynamic wind turbine, a sculpted EV fastback + Level-2 charger, utility poles & transformer, Neem trees, and data-driven instanced energy flow conduits.

![Interactive 3D Smart Home Digital Twin](docs/images/ecosync-ai-home-twin.jpg)

### 2. Multi-Environment Command Overview & Telemetry
> Synchronized real-time metrics, 24-hour solar vs. load forecasting, time-of-use tariff billing, anomaly explainability, and switchable Smart Home / Commercial / Community Microgrid views across 41 routes (10 landing/auth + 31 operational modules).

![Community Microgrid & Command Hub](docs/images/ecosync-ai-command-hub.jpg)

### 3. Nexus AI Dispatch Copilot
> Bilingual (English & Hindi) energy assistant backed by live API telemetry, TOU EV charging arbitrage optimization (e.g., saving ₹48 on overnight off-peak charging), solar-surplus pump scheduling, and human-in-the-loop proposal approval.

![Nexus AI Dispatch Core](docs/images/ecosync-ai-nexus-brain.jpg)

---

## Key Capabilities

- **Continuous 12-Section Landing & Full Auth Suite**: Animated splash screen (`/splash`), loading workspace (`/loading`), 12-section landing page (`/` & `/welcome`), registration with 6-digit single-use OTP email verification (`/register`, `/verify-email`), login (`/login`), password recovery (`/forgot-password`, `/reset-password`), login confirmation (`/login-success`), and active session revocation (`/profile`, `/logout`).
- **31 Connected Energy Operations Routes (`/overview` → `/settings`)**: Live Monitoring, Analytics, AI Forecast, Bills & Tariffs, Devices & Rooms, Automation Rules, Anomaly Detection, Solar, Battery, EV Charging, 3D Digital Twin, Community Microgrid, P2P Energy Trading, Load Balancing, Weather, Nexus AI, Optimization Queue, Carbon Accounting, Goals, PDF/CSV/XLSX Reports, Notifications, Properties, RBAC Admin, Profile, Subscription, and Settings.
- **Physically Based 3D Rendering (`/digital-twin`)**: ACES Filmic tone mapping, local PMREM HDR lighting, soft shadows & baked contact shadows, subtle bloom, Night/Day toggle, Fullscreen mode, auto-fit camera framing, smooth asset focus, and WebGL-safe fallback.

---

## Energy Balance & Simulation

At every simulated time step, EcoSync Nexus enforces AC-side energy conservation:

$$\text{Solar} + \text{Wind} + \text{Grid Import} + \text{Battery Discharge} = \text{Building Load} + \text{Battery Charge} + \text{Grid Export}$$

For **Neem House (`home`)**, active solar generation of `6.42 kW` serves `4.32 kW` building demand while directing the remaining **`2.10 kW`** into **Battery Charging** (`78%` SoC, `0.105 kW` internal conversion heat at 95% efficiency), keeping grid import and export at `0.00 kW`.

---

## Quick Start (Windows PowerShell)

```powershell
# 1. Install dependencies, initialize SQLite/Alembic DB, and verify demo fixtures
.\setup.ps1

# 2. Launch FastAPI Backend (127.0.0.1:8000) and Vite Frontend (127.0.0.1:5173)
.\start.ps1
```

- **Landing Page**: `http://127.0.0.1:5173/welcome`
- **Live Demo Dashboard**: `http://127.0.0.1:5173/overview`
- **3D Digital Twin**: `http://127.0.0.1:5173/digital-twin`
- **API Health & Swagger Docs**: `http://127.0.0.1:8000/api/health` · `http://127.0.0.1:8000/docs`

### Verification Commands

```powershell
# Backend API, RBAC, Auth & Conservation Tests
$env:PYTHONPATH="backend"; pytest tests/test_backend.py -v

# Frontend Lint & Production Build
cd frontend; npm run lint; npm run build; cd ..

# Playwright End-to-End & Responsive QA (360px - 1920px)
python tests/e2e_qa.py
```

---

## Documentation & Wiki

Full architecture breakdowns, energy equations, API guides, and deployment notes live on the **[EcoSync Nexus GitHub Wiki](https://github.com/Ranjeet7680/EcoSync-Nexus/wiki)**.

---

**EcoSync Nexus** — *Intelligent Energy. Connected Everywhere.*  
Developed by **Nexora Team** · Team Leader: **Ranjeet Kumar**
