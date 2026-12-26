# QA, Testing & Visual Verification

[← Back to Wiki Home](Home.md)

Every release of EcoSync Nexus is validated across backend unit/conservation tests, static TypeScript & ESLint checks, production Vite bundling, and headless Playwright sweeps over all **41 routes** on both desktop and mobile viewports.

---

## 1. Automated Verification Commands

```powershell
# 1. Backend API, Auth, RBAC & AC-Bus Conservation Tests
$env:PYTHONPATH="backend"; pytest tests/test_backend.py -v

# 2. Frontend Lint, Type-Check & Production Bundle
cd frontend; npm run lint; npx tsc -b; npm run build

# 3. Full 41-Route Playwright Multi-Viewport QA
python tests/e2e_qa.py
```

---

## 2. Verified Audit Metrics

| Check | Scope | Result |
|---|---|---|
| **ESLint (`npm run lint`)** | All `.ts` / `.tsx` modules in `frontend/src` | **0 errors** |
| **Vite + TypeScript Build (`npm run build`)** | Full production bundle (`1737` modules) | **Passing (`33.74s`)** |
| **Playwright Mobile Audit** | `390×844` touch viewport across all **41 routes** | **41 / 41 clean, 0 issues** (`0` console errors, `0` page errors, `0` overflow) |
| **Playwright Desktop Audit** | `1440×900` viewport across all **41 routes** | **41 / 41 passed, 0 failed** (`0` console errors, `0` page errors) |

---

## 3. Desktop & Mobile Rendered Verification

<table>
  <tr>
    <td width="50%" align="center">
      <img src="../qa/desktop_overview_rendered.png" alt="Desktop Command Overview" width="100%" />
      <br />
      <sub><strong>Desktop Command Overview (<code>1440×900</code>)</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="../qa/digital_twin_1440.png" alt="3D Digital Twin Desktop" width="100%" />
      <br />
      <sub><strong>3D Digital Twin Workspace (<code>1440×900</code>)</strong></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="../qa/microgrid_live_1440.png" alt="Microgrid Live Monitoring" width="100%" />
      <br />
      <sub><strong>Community Microgrid Live View (<code>1440×900</code>)</strong></sub>
    </td>
    <td width="50%" align="center">
      <img src="../qa/mobile_home_rendered.png" alt="Mobile Home Rendered" width="100%" />
      <br />
      <sub><strong>Mobile Command Home (<code>390px</code>)</strong></sub>
    </td>
  </tr>
</table>

See [`docs/qa/qa-report.md`](../qa/qa-report.md) for the complete per-route pass matrix (`/` through `/settings`).
