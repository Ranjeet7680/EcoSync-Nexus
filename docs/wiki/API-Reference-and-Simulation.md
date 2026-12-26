# API Reference, WebSocket Stream & Route Inventory

[← Back to Wiki Home](Home.md)

FastAPI exposes interactive Swagger/OpenAPI documentation at **`/docs`** when running locally (`http://127.0.0.1:8000/docs`).

---

## 1. WebSocket Live Telemetry Stream

- **Endpoint**: `ws://<host>/ws/telemetry?site_id=<home|office|microgrid>`
- **Cadence**: Pushes a fresh JSON energy snapshot every **`3.0 seconds`** computed via `compute_site_snapshot(db, site, state)`.
- **Fallback**: If the WebSocket connection cannot be established (such as serverless static Vercel hosting), the frontend seamlessly switches to local tick simulation (`staticDemoEngine.ts`).

---

## 2. REST API Endpoints (6 Routers)

### Authentication (`/api/auth` — `routers/auth.py`)
| Method | Path | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register account with `scrypt`-hashed password & generate 6-digit OTP |
| `POST` | `/api/auth/verify-email` | Verify 6-digit SHA-256 OTP (10m expiry, 5-attempt limit) |
| `POST` | `/api/auth/resend-otp` | Re-issue fresh verification code |
| `POST` | `/api/auth/login` | Authenticate credentials and set HMAC-SHA256 `HttpOnly` session cookie |
| `POST` | `/api/auth/firebase-exchange` | Exchange verified Firebase identity for backend session |
| `POST` | `/api/auth/forgot-password` | Request 6-digit password recovery token |
| `POST` | `/api/auth/reset-password` | Confirm reset token and rotate password hash |
| `GET` | `/api/auth/me` | Return authenticated profile & active sessions |
| `POST` | `/api/auth/logout` | Clear session cookie & revoke current token |
| `POST` | `/api/auth/sessions/{session_id}/revoke` | Terminate specific active session remotely |

### Core Telemetry, Sites & Forecasting (`/api` — `routers/core.py`)
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Service health & active database check |
| `GET` / `PATCH` | `/api/state` | Read or update global active site, currency, theme, language & demo clock |
| `GET` / `POST` | `/api/sites` | List sites (`home`, `office`, `microgrid`) or create custom property |
| `GET` | `/api/sites/{site_id}/snapshot` | Instantaneous AC-bus snapshot for a site |
| `POST` | `/api/sites/{site_id}/tick` | Advance simulation clock by one interval |
| `GET` | `/api/sites/{site_id}/telemetry` | Time-series power telemetry across selectable ranges (`15m`, `1h`, `6h`, `24h`, `7d`, `30d`) |
| `GET` | `/api/sites/{site_id}/analytics` | Usage breakdown, weekday×hour heatmap & period comparisons |
| `GET` | `/api/sites/{site_id}/forecast` | Multi-model holdout forecast + MAE/RMSE/MAPE benchmarks |
| `GET` | `/api/sites/{site_id}/weather` | GHI/DNI irradiance & cloud derating forecast |
| `GET` | `/api/sites/{site_id}/carbon` | $\text{CO}_2\text{e}$ emissions, avoided carbon & grid emission factors |
| `GET` / `POST` | `/api/scenarios`, `/api/scenarios/{id}/run` | List or execute predefined stress/demo scenarios |

### Devices & Rooms (`/api` — `routers/devices.py`)
- `GET /api/sites/{site_id}/devices`, `POST /api/sites/{site_id}/devices/pair`
- `GET /api/devices/{device_id}`, `PATCH /api/devices/{device_id}`, `DELETE /api/devices/{device_id}`
- `POST /api/devices/{device_id}/toggle`, `/offline`, `/recover`
- `GET /api/sites/{site_id}/rooms`, `POST /api/sites/{site_id}/rooms`

### Energy Markets, Tariffs, EV & Storage (`/api` — `routers/energy.py`)
- `GET /api/sites/{site_id}/bills`, `GET /api/sites/{site_id}/tariffs`, `PATCH /api/tariffs/{tariff_id}`
- `POST /api/ev/plan`, `GET /api/ev/schedules/{site_id}`, `POST /api/ev/approve`, `POST /api/ev/schedules/{schedule_id}/cancel`
- `POST /api/solar/surplus`, `POST /api/solar/pump/approve`, `PATCH /api/sites/{site_id}/battery`
- `GET /api/sites/{site_id}/microgrid`, `GET /api/sites/{site_id}/load-balancing`
- `GET` / `POST /api/sites/{site_id}/trades`, `POST /api/trades/{trade_id}/match`, `POST /api/trades/{trade_id}/cancel`
- `GET` / `POST /api/sites/{site_id}/goals`

### Automation & Nexus AI (`/api` — `routers/automation_ai.py`)
- `GET` / `POST /api/sites/{site_id}/automation`, `PATCH` / `DELETE /api/automation/{rule_id}`, `POST /api/automation/{rule_id}/test`
- `GET /api/sites/{site_id}/anomalies`, `POST /api/anomalies/{alert_id}/acknowledge`, `/resolve`
- `POST /api/nexus-ai/query`, `/approve`, `/dismiss`
- `GET /api/sites/{site_id}/optimizations`, `POST /api/optimizations/{opt_id}/approve`, `/dismiss`, `/undo`

### Reports, Notifications & Admin (`/api` — `routers/admin_reports.py`)
- `GET /api/sites/{site_id}/reports/preview`, `GET /api/sites/{site_id}/reports/export` (`pdf` / `csv` / `xlsx`)
- `GET /api/sites/{site_id}/notifications`, `POST /api/notifications/{notif_id}/read`
- `GET /api/admin/overview`, `POST /api/admin/role-check`, `POST /api/admin/fleet/recover-all`, `POST /api/admin/reset`

---

## 3. Deterministic Currency Conversion (`backend/app/config.py`)

| Currency | Symbol | Rate Relative to `1.00 USD` |
|---|---|---|
| `USD` | `$` | `1.0` |
| `INR` | `₹` | `84.0` |
| `EUR` | `€` | `0.92` |
