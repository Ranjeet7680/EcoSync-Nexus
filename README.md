# EcoSync-Nexus v5.0

<p align="center">
  <img src="docs/images/ecosync-banner.jpg" alt="EcoSync Nexus — Intelligent IoT & AI-Driven Micro-Energy Optimization Platform Banner" width="100%" />
</p>

<p align="center">
  <strong>Intelligent IoT &amp; AI-Driven Micro-Energy Optimization Platform</strong><br/>
  <em>Developed by Nexora Team · Team Leader — Ranjeet Kumar · Intelligent Energy. Connected Everywhere.</em>
</p>

<p align="center">
  <a href="https://ecosync-nexus-app.vercel.app"><strong>Live Vercel Deployment</strong></a> ·
  <a href="#quick-start-windows-powershell"><strong>Quick Start</strong></a> ·
  <a href="#vercel--backend-deployment"><strong>Deployment Guide</strong></a> ·
  <a href="#energy-balance--simulation"><strong>Energy Balance</strong></a>
</p>

---

## Overview

**EcoSync Nexus v5.0** is an enterprise energy command center for **Neem House (Smart Home & Solar)**, **Orchid Offices (Commercial Building)**, and **Suryanagar Community (Community Microgrid)**.

It pairs a dark-first **React 18 + TypeScript + Tailwind + Apache ECharts + Three.js / React Three Fiber** frontend with a **FastAPI + SQLAlchemy + Alembic + WebSocket** backend, **offline/static interactive demo fallback (`staticDemoEngine.ts`)**, and deterministic 90-day SQLite/JSON demonstration datasets.

---

## v5.0 Platform Capabilities

- **Command Overview (`/overview`)**: 14 KPI cards with animated counters & sparklines, customizable drag-and-drop widget grid (`localStorage` persisted), Live Energy Flow bar, Device Energy Ranking, Peak Tariffs, Activity Timeline, Active Alerts, Sustainability Progress, and Quick Automation Controls.
- **Interactive 3D Digital Twin (`/digital-twin`)**: Three distinct 3D architectural scenes (`SmartHouseMesh`, `OrchidOfficesMesh`, `CommunityMicrogridMesh`) with X-Ray transparent cutaway walls, indoor furniture/ceiling fans/server rack/elevator cab, Exploded view, Floor selector, Underground cable trench view, Thermal overlay, Sky Time-of-Day cycle (`night`/`day`/`sunrise`/`sunset`), Weather (`clear`/`cloudy`/`rain`), Guided Tour camera, PNG screenshot capture, Flow particle toggle, and animated `nxflow` SVG fallback when WebGL is disabled.
- **Live Monitoring, Analytics & AI Forecast (`/monitoring`, `/analytics`, `/forecast`)**: Zoomable ECharts telemetry with speed & playback scrubber, PNG/CSV export, Multi-Device compare, Sankey Energy Flow diagram, Weekday×Hour heatmap, Chronological holdout AI forecasting (`Ridge`, `Random Forest`, `GBM`, `Seasonal Naive`) with `MAE`/`RMSE`/`MAPE`/`WAPE` & Feature Importance.
- **Smart Devices, Automation & Phase 11 Simulators**: Bulk actions, inline device edit/delete, QR simulation pairing, drag-and-drop `IF -> CONDITION -> ACTION -> RESULT` automation builder with AND/OR & 8 templates, Floating Bilingual (`EN`/`HI`) Nexus AI Copilot with voice input, **What-If Simulator** (`/what-if`), **Power Outage Simulator** (`/outage-simulator`), **Solar ROI Calculator** (`/solar-roi`), **Energy Bill Analyzer** (`/bill-analyzer`), **24h Event Replay** (`/event-replay`), and **3-Minute Hackathon Guided Demo** (`Start Guided Demo`).
- **Keyboard & Display Polish**: Global Search (`Ctrl+K`), Dark/Light/Auto theme, Comfortable/Compact density modes, collapsible sidebar, single primary scrollbar, and clear separation of Demo Mode vs Backend API vs Firebase OAuth.

---

## Energy Balance & Simulation

At every simulated step, EcoSync Nexus enforces AC-side energy conservation without double-counting EV or battery conversion losses:

$$\text{Solar} + \text{Wind} + \text{Grid Import} + \text{Battery Discharge} = \text{Building Load} + \text{Battery Charge} + \text{Grid Export} + \text{Losses}$$

---

## Quick Start (Windows PowerShell)

```powershell
# 1. Install dependencies & initialize demo environment
.\setup.ps1

# 2. Launch FastAPI Backend (127.0.0.1:8000) and Vite Frontend (127.0.0.1:5173)
.\start.ps1
```

Or run frontend / backend separately:

```powershell
# Frontend dev server
cd frontend; npm install; npm run dev

# Backend server
cd backend; python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

---

## Environment Configuration

Copy `.env.example` to `.env` (backend) and `frontend/.env.local` (frontend):

- `DATABASE_URL`: SQLite (`sqlite:///./ecosync_nexus.db`) or PostgreSQL DSN
- `AUTH_SECRET`: Signing secret for local JWT sessions
- `VITE_API_BASE_URL` / `VITE_WS_URL`: FastAPI endpoint URLs (when blank or unreachable on static hosting, the frontend transparently falls back to `local-sim` / `bundled-json` demo mode)
- `VITE_FIREBASE_*`: Optional Firebase Web SDK client config for live Google OAuth & Email Auth

---

## Vercel & Backend Deployment

- **Vercel Frontend**: Configured via `vercel.json` (`cd frontend && npm install && npm run build`, output `frontend/dist`, SPA rewrites). Set `VITE_API_BASE_URL`, `VITE_WS_URL`, and optional `VITE_FIREBASE_*` in Vercel Project Environment Variables.
- **FastAPI Backend**: Deploy `backend/` on Render, Railway, Fly.io, or Cloud Run with `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, setting `DATABASE_URL`, `AUTH_SECRET`, and `CORS_ORIGINS=https://your-vercel-app.vercel.app`.

---

## Verification Commands

```powershell
# Backend API, RBAC, Auth & Conservation Tests
$env:PYTHONPATH="backend"; pytest tests/test_backend.py -v

# Frontend Lint, Type-Check & Production Build
cd frontend; npm run lint; npx tsc -b; npm run build

# Playwright End-to-End & Multi-Viewport QA (360px - 1920px)
python tests/e2e_qa.py
```
