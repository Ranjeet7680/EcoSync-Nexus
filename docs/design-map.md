# EcoSync Nexus — Design & Route Map

This document tracks every source frame in the Google Stitch export (`stitch_ecosync_nexus_energy_platform/`) and maps it alongside all 31 required application routes (`00`–`30`).

## 1. Stitch Export Source Frames & Assets

| Source Relative Path | Variant | Dimensions | Intended Route | Matching Assets | Implementation Status |
|---|---|---|---|---|---|
| `stitch_ecosync_nexus_energy_platform/desktop_overview/code.html` & `screen.png` | Desktop | `1280x1117` | `/overview` | `frontend/public/assets/ecosync-logo.png`, `frontend/public/assets/microgrid-twin.png` | Implemented (Exact Reference Match) |
| `stitch_ecosync_nexus_energy_platform/mobile_home/code.html` & `screen.png` | Mobile | `390x962` | `/overview` | `frontend/public/assets/ecosync-logo.png`, `frontend/public/assets/microgrid-twin.png` | Implemented (Exact Reference Match) |
| `stitch_ecosync_nexus_energy_platform/desktop_overview/images/image_1.png` | Shared Asset (also in `mobile_home/images/image_1.png`) | `1376x768` | `/overview`, `/digital-twin` | `frontend/public/assets/microgrid-twin.png` (plus interactive R3F 3D scene matching camera angle & layout) | Implemented |
| `stitch_ecosync_nexus_energy_platform/ecosync_nexus_smart_energy_logo_8f66c4.png/screen.png` | Brand Asset (also embedded as base64 in `code.html`) | `1536x1024` | Global Header & Rail, `/settings` | `frontend/public/assets/ecosync-logo.png` | Implemented |

## 2. Complete Route Inventory (00–30)

Desktop (`1280+`) and Mobile (`390`) variants are implemented as responsive layouts of the same route using shared design tokens from `DESIGN.md`.

| # | Route | Title | Design Source | Desktop / Mobile Layout | Status |
|---|---|---|---|---|---|
| 00 | `/overview` | Command Overview / Mobile Home | **Exact Stitch Reference** (`desktop_overview`, `mobile_home`) | 4-KPI strip + 8/4 3D Twin & Nexus AI + 7/5 Load Chart & Devices / Mobile stacked bento + 5-tab dock | Implemented |
| 01 | `/monitoring` | Live Monitoring | Inferred (Overview telemetry tokens) | Live WebSocket power balance strip, phase/meter table, selectable 15m/1h/6h/24h range, Pause/Resume | Implemented |
| 02 | `/analytics` | Energy Analytics | Inferred (Overview chart tokens) | Usage history bar/area chart, device breakdown donut, 7x24 consumption heatmap, period-over-period comparison | Implemented |
| 03 | `/forecast` | AI Forecasting | Inferred (Overview forecast chart tokens) | 24H / 7D / 30D forecast vs actual, same-time-last-week baseline + ridge/linear regression, calculated MAE/RMSE/MAPE | Implemented |
| 04 | `/bills` | Billing & Cost Projection | Inferred (KPI 4 & card tokens) | Projected monthly bill, running cost ticker, itemized tariff charges, past bills ledger | Implemented |
| 05 | `/tariffs` | Tariffs & Rate Calculator | Inferred (Form & table tokens) | Editable slabs & TOU windows (crossing midnight supported), live side-by-side flat vs TOU cost calculator | Implemented |
| 06 | `/devices` | Smart Devices | Inferred (Connected Smart Devices panel) | Search, filter by room/status/category, toggle controls, simulate offline/recover, link to add & detail | Implemented |
| 07 | `/devices/add` | Pair Smart Device | Inferred (Stepper & form tokens) | Simulated discovery & pairing progress, room assignment, protocol test, retry/fail simulation & success | Implemented |
| 08 | `/devices/:id` | Device Detail | Inferred (Telemetry & schedule tokens) | Live readings, 24h usage history chart, schedule editor, settings, manual override & offline recovery | Implemented |
| 09 | `/rooms` | Rooms & Zones | Inferred (Bento card & chart tokens) | Room/zone breakdown comparison chart, assign/reassign devices between rooms | Implemented |
| 10 | `/automation` | Automation Rules | Inferred (Action card & modal tokens) | Create, test-evaluate, edit, enable/disable, and delete conditional rules & schedules | Implemented |
| 11 | `/anomalies` | Anomaly Investigation | Inferred (Alert & evidence panel tokens) | Reproducible rule-based anomaly detector, evidence timeline & formula trace, acknowledge/resolve actions | Implemented |
| 12 | `/solar` | Solar & Renewable Energy | Inferred (KPI 2 & Twin Solar node tokens) | Live PV output, inverter telemetry, production history, grid exports & surplus pump scheduler | Implemented |
| 13 | `/battery` | Battery Storage (BESS) | Inferred (KPI 3 & Twin Battery node tokens) | SoC gauge, reserve floor slider, charge/discharge limits, power flow & backup duration calculator | Implemented |
| 14 | `/ev` | EV Smart Charging | Inferred (Nexus AI & Device tokens) | Target kWh, departure deadline, charger kW, flat vs TOU comparison (₹48 savings demo), approve/cancel schedule | Implemented |
| 15 | `/digital-twin` | Interactive 3D Digital Twin | **Paired with `image_1.png` + Stitch Twin Stage** | Full-viewport R3F Three.js scene matching reference angle & layout, orbit/zoom/reset, animated flows, WebGL fallback | Implemented |
| 16 | `/microgrid` | Community Microgrid | Inferred (Microgrid switcher & Twin tokens) | Community demand vs generation, prosumer site contributions, islanding reserve & grid balance | Implemented |
| 17 | `/energy-trading` | Peer-to-Peer Energy Trading | Inferred (Table & order form tokens) | Simulated energy offers, order matching engine, order cancellation & mock settlement ledger | Implemented |
| 18 | `/load-balancing` | Dynamic Load Balancing | Inferred (Control & comparison tokens) | Load shedding priorities, feeder capacity ceiling, before/after peak simulation | Implemented |
| 19 | `/weather` | Weather & Solar Irradiance | Inferred (Telemetry & chart tokens) | Sample weather forecast, GHI/DNI irradiance curve, cloud-cover derating & expected PV impact | Implemented |
| 20 | `/nexus-ai` | Nexus AI Assistant | Inferred (Nexus AI Dispatch card tokens) | English & Hindi bilingual assistant grounded in live API telemetry, proposal preview, approve/dismiss & log | Implemented |
| 21 | `/optimization` | AI Optimization Queue | Inferred (Action card tokens) | Ranked savings recommendations, impact breakdown, approve, dismiss and undo actions | Implemented |
| 22 | `/carbon` | Carbon Insights | Inferred (Carbon KPI & chart tokens) | Estimated CO2e emissions & avoided carbon, visible grid emission factor, assumptions & period comparison | Implemented |
| 23 | `/goals` | Energy & Budget Goals | Inferred (Progress & KPI card tokens) | Create/edit monthly kWh or currency budget goals, measured progress tracking in demo | Implemented |
| 24 | `/reports` | Reports & Exports | Inferred (Filter & table tokens) | Filter by site & date range, live preview matching dashboard figures, download real PDF, CSV & XLSX | Implemented |
| 25 | `/notifications` | Notifications Center | Inferred (Alert list & badge tokens) | Severity filters (info/warning/critical), read/unread toggles, deep links to affected devices/events | Implemented |
| 26 | `/properties` | Properties & Site Manager | Inferred (Environment switcher tokens) | Create/manage properties, side-by-side site comparison, switch active environment | Implemented |
| 27 | `/admin` | Administration & Audit Log | Inferred (RBAC table & log tokens) | Demo role switcher (`viewer` vs `admin`), device fleet health, server-enforced access checks, activity log | Implemented |
| 28 | `/profile` | User Profile | Inferred (Form & Mobile Profile dock tab) | Editable operator profile, notification preferences, session controls & account summary | Implemented |
| 29 | `/subscription` | Subscription & Billing Plans | Inferred (Card comparison & table tokens) | Demonstration tiers, monthly/annual cycle toggle, simulated invoice history | Implemented |
| 30 | `/settings` | Platform Settings & About | Inferred (Form & credits card tokens) | Theme (Dark/Light), language (EN/HI), currency (USD/INR/EUR), units, demo clock/reference mode, reset & Nexora credits | Implemented |


## 3. Latest Stitch Export — Public Landing & Authentication Suite (`stitch_ecosync_nexus_energy_platform (1)`)

| Source Relative Path | Variant | Dimensions | Intended Route | Matching Assets | Implementation Status |
|---|---|---|---|---|---|
| `auth_01_splash_screen_desktop/code.html` & `screen.png` | Desktop | `1280x884` | `/splash` | `frontend/public/assets/ecosync-logo.png` | Implemented (Exact Reference Match) |
| `auth_01_splash_screen_mobile/code.html` & `screen.png` | Mobile | `390x844` | `/splash` | `frontend/public/assets/ecosync-logo.png` | Implemented (Responsive Pairing) |
| `auth_02_welcome_landing_desktop/code.html` & `screen.png` | Desktop | `1280x884` | `/`, `/welcome` | `ecosync-logo.png`, `microgrid-twin.png`, `smart-home-twin.png`, `commercial-bess.png` | Implemented (12-Section Continuous Landing) |
| `auth_02_welcome_landing_tablet/code.html` & `screen.png` | Tablet | `768x1024` | `/`, `/welcome` | Same as desktop | Implemented (Responsive Grid) |
| `auth_02_welcome_landing_mobile/code.html` & `screen.png` | Mobile | `390x884` | `/`, `/welcome` | Same as desktop | Implemented (Responsive Mobile Nav + Sections) |
| `auth_03_login_page_desktop/code.html` & `screen.png` | Desktop | `1280x884` | `/login` | `ecosync-logo.png`, `microgrid-twin.png` | Implemented (FastAPI + Optional Firebase Auth) |
| `auth_03_login_page_mobile/code.html` & `screen.png` | Mobile | `390x844` | `/login` | Same as desktop | Implemented |
| `auth_04_create_account_desktop/code.html` & `screen.png` | Desktop | `1280x884` | `/register` | `ecosync-logo.png`, `smart-home-twin.png` | Implemented |
| `auth_04_create_account_mobile/code.html` & `screen.png` | Mobile | `390x844` | `/register` | Same as desktop | Implemented |
| `auth_05_email_verification_desktop/code.html` & `screen.png` | Desktop | `1280x884` | `/verify-email` | `ecosync-logo.png` | Implemented (6-digit OTP + Resend + 10m expiry) |
| `auth_07_reset_password_desktop/code.html` & `screen.png` | Desktop | `1280x884` | `/reset-password` | `ecosync-logo.png` | Implemented (Code + Password + Strength) |
| `auth_08_login_success_desktop/code.html` & `screen.png` | Desktop | `1280x884` | `/login-success` | `ecosync-logo.png` | Implemented (Animated Check + Auto-redirect to `/overview`) |
| `auth_08_login_success_mobile/code.html` & `screen.png` | Mobile | `390x844` | `/login-success` | `ecosync-logo.png` | Implemented |
| Inferred Loading State | Desktop / Mobile | Responsive | `/loading` | `ecosync-logo.png` | Implemented (Skeleton & Telemetry Boot Screen) |
| Inferred Recovery Request | Desktop / Mobile | Responsive | `/forgot-password` | `ecosync-logo.png` | Implemented (Sends Reset Code -> `/reset-password`) |
| Inferred Session Termination | Desktop / Mobile | Responsive | `/logout` | `ecosync-logo.png` | Implemented (Server Session Revoke -> `/login`) |
