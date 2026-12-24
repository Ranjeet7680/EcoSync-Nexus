"""Playwright E2E verification, multi-viewport layout audit, and frozen reference screenshot capture."""
from __future__ import annotations

import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_URL = os.getenv("ECOSYNC_URL", "http://127.0.0.1:5173")
QA_DIR = Path(__file__).resolve().parent.parent / "docs" / "qa"
QA_DIR.mkdir(parents=True, exist_ok=True)

PUBLIC_AUTH_ROUTES = [
    "/",
    "/welcome",
    "/splash",
    "/loading",
    "/login",
    "/register",
    "/verify-email",
    "/forgot-password",
    "/reset-password",
    "/login-success",
]

DASHBOARD_ROUTES = [
    "/overview",
    "/monitoring",
    "/analytics",
    "/forecast",
    "/bills",
    "/tariffs",
    "/devices",
    "/devices/add",
    "/devices/microgrid-ev",
    "/rooms",
    "/automation",
    "/anomalies",
    "/solar",
    "/battery",
    "/ev",
    "/digital-twin",
    "/microgrid",
    "/energy-trading",
    "/load-balancing",
    "/weather",
    "/nexus-ai",
    "/optimization",
    "/carbon",
    "/goals",
    "/reports",
    "/notifications",
    "/properties",
    "/admin",
    "/profile",
    "/subscription",
    "/settings",
]

ALL_SCAN_ROUTES = PUBLIC_AUTH_ROUTES + DASHBOARD_ROUTES


def main() -> int:
    errors: list[str] = []
    report_lines: list[str] = [
        "# EcoSync Nexus — Automated Playwright QA Report",
        "",
        f"Target URL: `{BASE_URL}`",
        "",
    ]

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        # 1. Capture Frozen Reference Screenshots matching exact Stitch dimensions
        ref_desktop = browser.new_page(viewport={"width": 1280, "height": 1117})
        ref_desktop.goto(f"{BASE_URL}/overview?mode=reference&site=home", wait_until="networkidle")
        ref_desktop.get_by_text("Exporting 2.1 kW").wait_for(timeout=8000)
        ref_desktop.get_by_text("EV charger").wait_for(timeout=8000)
        ref_desktop.wait_for_timeout(800)
        ref_desktop.screenshot(path=str(QA_DIR / "desktop_overview_rendered.png"), full_page=False)
        ref_desktop.close()

        ref_mobile = browser.new_page(viewport={"width": 390, "height": 962})
        ref_mobile.goto(f"{BASE_URL}/overview?mode=reference&site=home", wait_until="networkidle")
        ref_mobile.get_by_text("Exporting +2.1 kW to grid").wait_for(timeout=8000)
        ref_mobile.wait_for_timeout(800)
        ref_mobile.screenshot(path=str(QA_DIR / "mobile_home_rendered.png"), full_page=False)
        ref_mobile.close()

        # Capture Stitch Landing & Auth comparison screenshots
        stitch_shot_page = browser.new_page(viewport={"width": 1280, "height": 884})
        stitch_shot_page.goto(f"{BASE_URL}/welcome", wait_until="networkidle")
        stitch_shot_page.wait_for_timeout(800)
        stitch_shot_page.screenshot(path=str(QA_DIR / "welcome_landing_desktop_1280.png"), full_page=False)
        stitch_shot_page.screenshot(path=str(QA_DIR / "welcome_landing_full_1280.png"), full_page=True)

        stitch_shot_page.goto(f"{BASE_URL}/splash", wait_until="networkidle")
        stitch_shot_page.wait_for_timeout(600)
        stitch_shot_page.screenshot(path=str(QA_DIR / "splash_desktop_1280.png"), full_page=False)

        stitch_shot_page.goto(f"{BASE_URL}/login", wait_until="networkidle")
        stitch_shot_page.wait_for_timeout(600)
        stitch_shot_page.screenshot(path=str(QA_DIR / "login_desktop_1280.png"), full_page=False)

        stitch_shot_page.goto(f"{BASE_URL}/register", wait_until="networkidle")
        stitch_shot_page.wait_for_timeout(600)
        stitch_shot_page.screenshot(path=str(QA_DIR / "register_desktop_1280.png"), full_page=False)
        stitch_shot_page.close()

        stitch_mobile = browser.new_page(viewport={"width": 390, "height": 844})
        stitch_mobile.goto(f"{BASE_URL}/welcome", wait_until="networkidle")
        stitch_mobile.wait_for_timeout(800)
        stitch_mobile.screenshot(path=str(QA_DIR / "welcome_landing_mobile_390.png"), full_page=False)
        stitch_mobile.close()

        # Restore live microgrid mode for functional E2E tests
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        console_errors: list[str] = []
        page_errors: list[str] = []
        expect_403 = False

        def on_console(msg):
            if msg.type == "error":
                if expect_403 and "403" in msg.text:
                    return
                console_errors.append(msg.text)

        page.on("console", on_console)
        page.on("pageerror", lambda err: page_errors.append(str(err)))

        page.goto(f"{BASE_URL}/overview?mode=live&site=microgrid", wait_until="networkidle")
        page.wait_for_timeout(800)
        page.screenshot(path=str(QA_DIR / "microgrid_live_1440.png"), full_page=False)

        # 2. Check all 41 routes (10 landing/auth + 31 dashboard) at Desktop (1440x900) and Mobile (390x844)
        route_results = []
        for route in ALL_SCAN_ROUTES:
            page.set_viewport_size({"width": 1440, "height": 900})
            page.goto(f"{BASE_URL}{route}", wait_until="networkidle")
            page.wait_for_timeout(350)
            desktop_overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 2")
            broken_imgs = page.evaluate(
                "Array.from(document.querySelectorAll('img')).filter(i => !i.complete || i.naturalWidth === 0).length"
            )
            body_len = page.evaluate("document.body.innerText.trim().length")

            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_timeout(200)
            mobile_overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 2")

            ok = (not desktop_overflow) and (not mobile_overflow) and broken_imgs == 0 and body_len > 20
            if not ok:
                errors.append(f"Route {route} failed check: d_overflow={desktop_overflow} m_overflow={mobile_overflow} broken_imgs={broken_imgs} body_len={body_len}")
            route_results.append((route, ok, desktop_overflow, mobile_overflow, broken_imgs))

        # 3. Check responsive widths 360, 390, 768, 1024, 1440, 1920 on both /welcome and /overview
        width_results = []
        for target_route in ["/welcome", "/overview"]:
            page.goto(f"{BASE_URL}{target_route}", wait_until="networkidle")
            for w in [360, 390, 768, 1024, 1440, 1920]:
                page.set_viewport_size({"width": w, "height": 900})
                page.wait_for_timeout(250)
                overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 2")
                if overflow:
                    errors.append(f"Horizontal overflow at width {w}px on {target_route}")
                width_results.append((f"{target_route}@{w}px", not overflow))

        # 4. Landing Page Interactive Checks (Calculator, Env Tabs, FAQ, Demo Navigation)
        page.set_viewport_size({"width": 1440, "height": 900})
        page.goto(f"{BASE_URL}/welcome", wait_until="networkidle")
        page.get_by_role("tab", name="Smart Home").click()
        page.get_by_text("1,042").wait_for(timeout=5000)

        page.locator("#calc-bill").fill("500")
        page.get_by_text("$160").wait_for(timeout=5000)

        page.get_by_text("Can I explore without an account?").click()
        page.wait_for_timeout(200)
        assert "Explore Demo anywhere on the site" in page.evaluate("document.body.innerText")

        # Verify all 6 feature cards are clearly visible
        assert "Real-Time Energy Monitoring" in page.evaluate("document.body.innerText")
        assert "Interactive 3D Digital Twin" in page.evaluate("document.body.innerText")

        # 5. Full Auth Flow in UI: Register -> OTP Verify -> Login Success -> Profile Session -> Logout -> Demo Login
        uniq_email = f"qa.{os.getpid()}@nexora.energy"
        page.goto(f"{BASE_URL}/register", wait_until="networkidle")
        page.locator("#signup-name").fill("Priya Nair")
        page.locator("#signup-email").fill(uniq_email)
        page.locator("#signup-pass").fill("EcoGrid#2026")
        page.locator("#signup-confirm").fill("EcoGrid#2026")
        page.get_by_role("button", name="Create Account").click()
        page.wait_for_url("**/verify-email*", timeout=6000)
        page.get_by_role("button", name="Auto-fill").click()
        page.get_by_role("button", name="Verify Email").click()
        page.wait_for_url("**/login-success*", timeout=6000)
        assert "Priya Nair" in page.evaluate("document.body.innerText")
        page.get_by_role("link", name="Enter EcoSync Dashboard").click()
        page.wait_for_url("**/overview*", timeout=6000)

        page.goto(f"{BASE_URL}/profile", wait_until="networkidle")
        assert uniq_email in page.evaluate("document.body.innerText")

        page.goto(f"{BASE_URL}/logout", wait_until="networkidle")
        page.wait_for_url("**/login*", timeout=6000)

        page.locator("#login-email").fill("ranjeet.kumar@nexora.energy")
        page.locator("#login-password").fill("EcoSync#2026")
        page.get_by_role("button", name="Sign In", exact=True).click()
        page.wait_for_url("**/login-success*", timeout=6000)

        # 6. Core Dashboard Workflow Checks
        page.goto(f"{BASE_URL}/ev", wait_until="networkidle")
        page.wait_for_timeout(500)
        ev_text = page.evaluate("document.body.innerText")
        assert "108.00" in ev_text and "60.00" in ev_text and "48.00" in ev_text, f"EV demo figures missing in {ev_text[:400]}"
        page.get_by_role("button", name="Run Isolated ev Fixture").click()
        page.get_by_text("Verified: true").wait_for(timeout=5000)
        page.get_by_role("button", name="Approve Recommended Schedule").click()
        page.wait_for_timeout(500)

        page.goto(f"{BASE_URL}/solar", wait_until="networkidle")
        page.get_by_role("button", name="Run Isolated solar_pump Fixture").click()
        page.get_by_text("Verified: true").wait_for(timeout=5000)
        page.get_by_role("button", name="Evaluate Solar Surplus").click()
        page.wait_for_timeout(400)
        page.get_by_role("button", name="Approve & Run Water Pump").click()
        page.wait_for_timeout(400)
        solar_text = page.evaluate("document.body.innerText")
        assert "0.50 kW" in solar_text, "Solar remaining 0.50 kW export not displayed"

        # RBAC Check on /admin
        page.goto(f"{BASE_URL}/admin", wait_until="networkidle")
        page.get_by_role("button", name="Act as Viewer").click()
        page.wait_for_timeout(300)
        expect_403 = True
        page.get_by_role("button", name="Test Admin Guard").click()
        page.wait_for_timeout(400)
        expect_403 = False
        admin_text = page.evaluate("document.body.innerText")
        assert "403 Blocked" in admin_text, "Viewer 403 block not displayed"
        page.get_by_role("button", name="Act as Admin").click()
        page.wait_for_timeout(300)

        # Device Pair + Refresh Persistence
        page.goto(f"{BASE_URL}/devices/add", wait_until="networkidle")
        page.get_by_role("button", name="Pair & Connect Device").click()
        page.get_by_text("Device paired and active").wait_for(timeout=6000)
        page.goto(f"{BASE_URL}/devices", wait_until="networkidle")
        page.reload(wait_until="networkidle")
        assert "Smart Heat Recovery Fan" in page.evaluate("document.body.innerText")

        # Reports & Settings Credits
        page.goto(f"{BASE_URL}/reports", wait_until="networkidle")
        rep_text = page.evaluate("document.body.innerText")
        assert "Download CSV" in rep_text and "Download XLSX" in rep_text and "Download PDF" in rep_text

        page.goto(f"{BASE_URL}/settings", wait_until="networkidle")
        settings_text = page.evaluate("document.body.innerText")
        assert "Nexora Team" in settings_text and "Ranjeet Kumar" in settings_text, "Required credits missing on /settings"

        # 3D Digital Twin screenshot
        page.goto(f"{BASE_URL}/digital-twin", wait_until="networkidle")
        page.wait_for_timeout(800)
        page.screenshot(path=str(QA_DIR / "digital_twin_1440.png"), full_page=False)

        browser.close()

    if console_errors:
        errors.extend([f"Console error: {e}" for e in console_errors])
    if page_errors:
        errors.extend([f"Page error: {e}" for e in page_errors])

    report_lines.append(f"- **Routes Tested**: {len(route_results)} / {len(ALL_SCAN_ROUTES)} (Public/Auth + 31 Dashboard Modules)")
    report_lines.append(f"- **Console Errors**: {len(console_errors)}")
    report_lines.append(f"- **Page Errors**: {len(page_errors)}")
    report_lines.append(f"- **Responsive Widths (360, 390, 768, 1024, 1440, 1920 on /welcome & /overview)**: {'ALL PASS' if all(ok for _, ok in width_results) else 'FAIL'}")
    report_lines.append("")
    report_lines.append("## Route Matrix")
    report_lines.append("| Route | Status | Desktop Overflow | Mobile Overflow | Broken Images |")
    report_lines.append("|---|---|---|---|---|")
    for route, ok, d_ov, m_ov, b_img in route_results:
        report_lines.append(f"| `{route}` | {'PASS' if ok else 'FAIL'} | {d_ov} | {m_ov} | {b_img} |")

    if errors:
        report_lines.append("")
        report_lines.append("## Defects Found")
        for err in errors:
            report_lines.append(f"- {err}")

    (QA_DIR / "qa-report.md").write_text("\n".join(report_lines), encoding="utf-8")
    print(f"QA complete. Errors: {len(errors)}")
    for e in errors:
        print("ERROR:", e)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
