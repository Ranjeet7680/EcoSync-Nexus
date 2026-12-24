---
version: "1.0"
name: EcoSync Nexus Design System
description: Extracted directly from Google Stitch export (desktop_overview/code.html, mobile_home/code.html, and screen.png references).
colors:
  primary: "#10B981"
  on-primary: "#002113"
  primary-container: "#003824"
  on-primary-container: "#6FFBBE"
  secondary: "#2563EB"
  secondary-dark: "#618BFF"
  tertiary: "#06B6D4"
  surface: "#080F1C"
  surface-container-low: "#0D1627"
  surface-container: "#121E33"
  surface-container-high: "#192842"
  on-surface: "#F1F5F9"
  on-surface-variant: "#94A3B8"
  outline: "#64748B"
  outline-variant: "#1E293B"
  light-primary: "#006C49"
  light-primary-container: "#6FFBBE"
  light-on-primary-container: "#002113"
  light-surface: "#F5F8FC"
  light-surface-container-low: "#FFFFFF"
  light-surface-container: "#EBF1F8"
  light-surface-container-high: "#E1E9F4"
  light-on-surface: "#0F172A"
  light-on-surface-variant: "#475569"
  light-outline-variant: "#CBD5E1"
  success: "#10B981"
  warning: "#F59E0B"
  error: "#EF4444"
typography:
  display-lg:
    fontFamily: Space Grotesk
    fontSize: 40px
    fontWeight: 700
    lineHeight: 46px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: Space Grotesk
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.3px
  headline-lg:
    fontFamily: Space Grotesk
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: Space Grotesk
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
  title-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  body-lg:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
  mono-lg:
    fontFamily: Space Mono
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
  mono-md:
    fontFamily: Space Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
  mono-sm:
    fontFamily: Space Mono
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
rounded:
  sm: 8px
  default: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 20px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
components:
  card-elevated:
    backgroundColor: "{colors.surface-container-low}"
    rounded: "{rounded.xl}"
    padding: 20px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    height: 44px
---

# EcoSync Nexus Design System

## Overview
EcoSync Nexus is an Intelligent IoT & AI-Driven Micro-Energy Optimization Platform. The visual language is high-contrast dark telemetry (`#080F1C` canvas, `#0D1627` cards, `#121E33` nested containers, `#1E293B` 1px borders) with Emerald Green (`#10B981`) for active/solar generation, Electric Blue (`#2563EB` / `#618BFF`) for consumption/battery storage, and Cyan (`#06B6D4`) for AI forecasts and carbon savings. A complete light mode theme is preserved from the Stitch Tailwind specification.

## Colors
All dark and light tokens match the Stitch export (`desktop_overview/code.html` and `mobile_home/code.html`).

## Typography
- Display & Headlines: `Space Grotesk` (600, 700)
- Body, Titles & Labels: `Inter` (400, 500, 600)
- Telemetry & Numeric Values: `Space Mono` (400, 700) with `tabular-nums`
- Icons: `Material Symbols Outlined`

## Layout
- Desktop: Fixed `240px` (`w-60`) left navigation rail with brand lockup, 11 primary section links, collapsible full-module drawer trigger, and bottom `Grid Sync Active` card; sticky glassmorphic header with title, subtitle, `Demonstration Data` pill, 3-environment switcher (`Smart Home`, `Commercial`, `Microgrid`), and theme toggle; `max-w-[1440px]` bento grid (`4-column KPI strip`, `8+4` 3D Digital Twin + Nexus AI Dispatch, `7+5` Load & AI Forecast Chart + Connected Smart Devices).
- Mobile: Sticky compact header with logo, `Demonstration Data` label, drawer menu trigger, and theme toggle; 3-column environment pills; full-width Grid Independence gauge; 2-column Solar/Battery cards; compact 3D Energy Twin; Nexus AI optimization card; Active IoT Devices list; fixed 5-tab bottom navigation (`Home`, `Analytics`, `Devices`, `Nexus AI`, `Profile`) with safe-area padding (`pb-24`).

## Elevation & Depth
Flat tonal surfaces separated by crisp `1px` `#1E293B` (`dark-outline-variant`) or `#CBD5E1` (`light-outline-variant`) borders and glassmorphic `backdrop-blur-md` sticky bars.

## Shapes
Generous card rounding (`24px` / `rounded-xl` for top-level cards, `20px` / `rounded-lg` for inner stages, `16px` / `rounded-md` for sub-cards, `9999px` / `rounded-full` for pills, tabs, and buttons).

## Components
KPI cards, circular SVG/gauge rings, ECharts time-series and breakdown charts, interactive React Three Fiber 3D twin stage with bottom dark telemetry scrim, pill switches, device toggle switches, confirmation dialogs, and toast notifications.

## Do's and Don'ts
- Do preserve the exact hierarchy, panel proportions, borders, and typography of the Stitch reference frames.
- Do keep the visible `Demonstration Data` indicator across the experience.
- Don't add decorative purple gradients, marketing hero banners, or unrequested landing pages.
- Don't embed reference screenshots as the dashboard UI or use iframes.
