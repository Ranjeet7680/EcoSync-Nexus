# Authentication, Setup & Vercel Deployment

[← Back to Wiki Home](Home.md)

---

## 1. Authentication & Security Design

- **Guest Demo Mode**: Visitors can click **Explore Demo** on `/welcome` or `/login` to explore all operational modules immediately without creating an account.
- **Auth Route Suite**: Standalone full-screen views at `/splash`, `/loading`, `/welcome`, `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `/login-success`, and `/logout`.
- **Credential Hardening (`backend/app/auth_service.py`)**:
  - Salted `scrypt` password hashing.
  - Single-use 6-digit OTP verification tokens stored as SHA-256 digests (`10-minute` TTL, `5-attempt` cap).
  - HMAC-SHA256 signed `HttpOnly` session cookies with Bearer header support and active-session revocation from `/profile`.
- **Optional Firebase OAuth (`frontend/src/lib/firebase.ts`)**: Supports live Google Sign-In when `VITE_FIREBASE_*` keys are supplied in `frontend/.env.local` or Vercel Environment Variables.
- **Demo Account**: `ranjeet.kumar@nexora.energy` / `EcoSync#2026`

---

## 2. Local Development Setup

### Windows PowerShell (One-Command Setup & Run)

```powershell
# Creates backend\.venv, installs Python & npm dependencies, runs Alembic migrations
.\setup.ps1

# Launches FastAPI (127.0.0.1:8000) and Vite (127.0.0.1:5173)
.\start.ps1
```

### Docker Compose

```bash
docker compose up --build
```

---

## 3. Vercel Frontend Deployment & Chunk Recovery

- **Live Production URL**: https://ecosync-nexus-app.vercel.app
- **Build Configuration (`vercel.json`)**:
  - Install: `cd frontend && npm install`
  - Build: `cd frontend && npm run build`
  - Output: `frontend/dist`
  - SPA Rewrite: `/* -> /index.html`
  - Security Headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`
- **Stale-Chunk Auto-Recovery (`App.tsx` + `RouteErrorBoundary.tsx`)**:
  - Because Vite produces content-hashed dynamic route bundles (`assets/*.js`), already-open tabs navigating after a fresh Vercel deployment can encounter `Failed to fetch dynamically imported module`.
  - `lazyPage()` catches chunk-fetch failures, performs a single `sessionStorage`-guarded (`ecosync-chunk-reload-v1`) automatic reload to fetch the new bundle manifest, and `RouteErrorBoundary` offers a `"New App Version Available"` / `"Reload App"` fallback if a subsequent failure occurs.
- **Secret Hygiene**: Never commit `.env` or `frontend/.env.local`. Manage production `VITE_*` and backend environment keys inside Vercel Project Settings and your Python host dashboard.
