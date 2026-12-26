# EcoSync Nexus v5.0 Implementation Plan

## Phase 1–2: Tokens, Centralized Data Service & Shell UX
- Update `tailwind.config.js` & `index.css` to v5.0 palette (`#050B14`, `#091321`, `#101C2C`, `#10D99A`, `#00D9FF`, `#397BFF`, `#9466FF`, `#FFB547`, `#FF5263`) + Auto/Dark/Light theme support + single primary scrollbar.
- Upgrade `staticDemoEngine.ts` + `api.ts` + `EcoSyncContext.tsx` with explicit `dataSource` status (`production-api`, `websocket`, `local-sim`, `bundled-json`, `offline-cache`), retry/error handling, device delete/bulk actions, Sankey/forecast models, outage & what-if persistence.
- Upgrade `LayoutShell.tsx` with collapsible sidebar, compact/comfortable density toggle, `Ctrl+K` global search palette, fullscreen mode, and "Start Guided Demo" trigger.

## Phase 3: Advanced 3D Digital Twin (Three Distinct Worlds)
- Upgrade `SmartHouseMesh.tsx` with transparent wall cutaway & indoor furniture/appliances/animated ceiling fans.
- Upgrade `OrchidOfficesMesh.tsx` with floor-by-floor lighting, server room, animated elevator, commercial HVAC & parking EV bay.
- Create `CommunityMicrogridMesh.tsx` for Suryanagar Community (residential + commercial + solar farm + dual wind + BESS + transmission tower + moving vehicles + control center).
- Upgrade `PostEffectsAndRig.tsx`, `EnvironmentLandscape.tsx`, `EnergyFlowNetwork.tsx`, and `DigitalTwinStage.tsx` with floor inspection, exploded view, underground cables, thermal heatmap overlay, day/night/sunrise/sunset + weather particles, guided 3D camera tour, screenshot capture, color-coded flow particles (Green/Blue/Cyan/Purple/Orange/Red), and interactive SVG fallback.

## Phase 4–11: Overview, Monitoring, Analytics, Forecasting, Copilot, Automation & Simulators
- Upgrade `OverviewPage.tsx` with 14 interactive KPIs + sparklines + drag-and-drop customizable widgets.
- Upgrade `MonitoringAnalyticsPages.tsx` with full ECharts suite (Sankey, multi-chart Monitoring, PNG/CSV export, playback, Ridge/Naive/RF/GBM-Lite forecasts + WAPE + feature importance).
- Add `NexusCopilotFloat.tsx` (bilingual EN/HI, optional voice input, outage command, confirmation cards).
- Upgrade `DevicesRoomsPages.tsx` (bulk actions, edit/delete, QR pairing simulation) and `AutomationAnomaliesPages.tsx` (drag-and-drop IF->CONDITION->ACTION->RESULT, AND/OR, conflict check, 8 templates, undo).
- Add `AdvancedModulesPages.tsx` for What-If Simulator, Power Outage Simulator, Solar ROI Calculator, Energy Bill Analyzer, and 3D Energy Event Replay, plus enhancements to Goals, Weather, Battery, EV, Trading, and Reports (PDF/CSV/XLSX/PNG/JSON).

## Phase 12–17: Guided Demo, Auth, Testing & Docs
- Add `GuidedDemoOverlay.tsx` (3-minute 8-chapter interactive presentation).
- Harden `AuthPages.tsx` & `firebase.ts` + backend `DELETE /api/devices/{id}`.
- Update `README.md`, `.env.example`, `tests/test_backend.py`, and run Playwright multi-viewport QA + `eslint` + `tsc` + `vite build`.
