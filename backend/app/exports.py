"""Real CSV, XLSX, and PDF report generators backed by EcoSync_Nexus_Demo.sqlite."""
from __future__ import annotations

import csv
import io
from typing import Any

import xlsxwriter
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.config import convert_currency
from app.models import Site


def build_report_summary_from_demo(
    site: Site,
    readings: list[dict[str, Any]],
    daily_rows: list[dict[str, Any]],
    currency: str,
    symbol: str,
    start_date: str,
    end_date: str,
) -> dict[str, Any]:
    count = len(readings)
    if daily_rows:
        total_solar_kwh = round(sum(r["solar_kwh"] for r in daily_rows), 2)
        total_load_kwh = round(sum(r["load_kwh"] for r in daily_rows), 2)
        total_import_kwh = round(sum(r["imported_kwh"] for r in daily_rows), 2)
        total_export_kwh = round(sum(r["exported_kwh"] for r in daily_rows), 2)
        peak_load_kw = round(max((r["peak_load_kw"] for r in daily_rows), default=0.0), 2)
        energy_charge_inr = round(sum(r["import_cost_inr"] for r in daily_rows), 2)
    else:
        total_solar_kwh = round(sum(r["solar_kw"] * 0.25 for r in readings), 2)
        total_load_kwh = round(sum(r["energy_used_kwh"] for r in readings), 2)
        total_import_kwh = round(sum(r["imported_kwh"] for r in readings), 2)
        total_export_kwh = round(sum(r["exported_kwh"] for r in readings), 2)
        peak_load_kw = round(max((r["load_kw"] for r in readings), default=0.0), 2)
        energy_charge_inr = round(sum(r["import_cost_inr"] for r in readings), 2)

    avg_solar = round(sum(r["solar_kw"] for r in readings) / max(1, count), 2)
    avg_load = round(sum(r["load_kw"] for r in readings) / max(1, count), 2)
    carbon_saved_kg = round(total_solar_kwh * site.grid_emission_factor_kg_per_kwh, 2)
    converted_charge = convert_currency(energy_charge_inr, "INR", currency)

    return {
        "site_id": site.id,
        "site_name": site.name,
        "timezone": site.timezone,
        "currency": currency,
        "currency_symbol": symbol,
        "start_date": start_date,
        "end_date": end_date,
        "interval_count": count,
        "daily_count": len(daily_rows),
        "total_solar_kwh": total_solar_kwh,
        "total_load_kwh": total_load_kwh,
        "total_import_kwh": total_import_kwh,
        "total_export_kwh": total_export_kwh,
        "avg_solar_kw": avg_solar,
        "avg_load_kw": avg_load,
        "peak_load_kw": peak_load_kw,
        "energy_charge": converted_charge,
        "feed_in_credit": 0.0,
        "fixed_charge": 0.0,
        "net_amount": converted_charge,
        "carbon_saved_kg": carbon_saved_kg,
    }


def export_csv_bytes(summary: dict[str, Any], readings: list[dict[str, Any]]) -> bytes:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["EcoSync Nexus Energy Report (Synthetic Demo Data)"])
    writer.writerow(["Site", summary["site_name"], "Period", f"{summary['start_date']} to {summary['end_date']}"])
    writer.writerow(["Currency", summary["currency"], "Net Amount", summary["net_amount"], "Carbon Saved (kg)", summary["carbon_saved_kg"]])
    writer.writerow(["Total Solar (kWh)", summary["total_solar_kwh"], "Total Load (kWh)", summary["total_load_kwh"], "Import (kWh)", summary["total_import_kwh"], "Export (kWh)", summary["total_export_kwh"]])
    writer.writerow([])
    writer.writerow([
        "Timestamp (UTC)",
        "Local Date (IST)",
        "Local Time (IST)",
        "Solar (kW)",
        "Building Load (kW)",
        "Battery Charge (kW)",
        "Battery Discharge (kW)",
        "Grid Import (kW)",
        "Grid Export (kW)",
        "Battery SoC (%)",
        "Import Cost (INR)",
    ])
    for r in readings:
        writer.writerow([
            r["ts_utc"],
            r["local_date"],
            r["local_time"],
            round(r["solar_kw"], 3),
            round(r["load_kw"], 3),
            round(r["battery_charge_kw"], 3),
            round(r["battery_discharge_kw"], 3),
            round(r["grid_import_kw"], 3),
            round(r["grid_export_kw"], 3),
            round(r["battery_soc_end_pct"], 2),
            round(r["import_cost_inr"], 4),
        ])
    return buf.getvalue().encode("utf-8")


def export_xlsx_bytes(summary: dict[str, Any], readings: list[dict[str, Any]]) -> bytes:
    out = io.BytesIO()
    wb = xlsxwriter.Workbook(out, {"in_memory": True})
    ws_sum = wb.add_worksheet("Summary")
    ws_data = wb.add_worksheet("Intervals_15min")

    bold = wb.add_format({"bold": True})
    ws_sum.write(0, 0, "EcoSync Nexus Energy Report (Synthetic Demo Data)", bold)
    rows = [
        ("Site", summary["site_name"]),
        ("Period", f"{summary['start_date']} to {summary['end_date']}"),
        ("Timezone", summary["timezone"]),
        ("Currency", summary["currency"]),
        ("15-Min Intervals", summary["interval_count"]),
        ("Total Solar (kWh)", summary["total_solar_kwh"]),
        ("Total Building Load (kWh)", summary["total_load_kwh"]),
        ("Grid Import (kWh)", summary["total_import_kwh"]),
        ("Grid Export (kWh)", summary["total_export_kwh"]),
        ("Net Energy Charge", summary["net_amount"]),
        ("Carbon Avoided (kg CO2e)", summary["carbon_saved_kg"]),
    ]
    for r_idx, (k, v) in enumerate(rows, start=2):
        ws_sum.write(r_idx, 0, k, bold)
        ws_sum.write(r_idx, 1, v)

    headers = [
        "Timestamp (UTC)", "Local Date", "Local Time", "Solar (kW)", "Load (kW)",
        "Batt Charge (kW)", "Batt Discharge (kW)", "Grid Import (kW)", "Grid Export (kW)", "SoC (%)", "Cost (INR)",
    ]
    for c_idx, h in enumerate(headers):
        ws_data.write(0, c_idx, h, bold)
    for r_idx, r in enumerate(readings, start=1):
        ws_data.write(r_idx, 0, r["ts_utc"])
        ws_data.write(r_idx, 1, r["local_date"])
        ws_data.write(r_idx, 2, r["local_time"])
        ws_data.write(r_idx, 3, round(r["solar_kw"], 3))
        ws_data.write(r_idx, 4, round(r["load_kw"], 3))
        ws_data.write(r_idx, 5, round(r["battery_charge_kw"], 3))
        ws_data.write(r_idx, 6, round(r["battery_discharge_kw"], 3))
        ws_data.write(r_idx, 7, round(r["grid_import_kw"], 3))
        ws_data.write(r_idx, 8, round(r["grid_export_kw"], 3))
        ws_data.write(r_idx, 9, round(r["battery_soc_end_pct"], 2))
        ws_data.write(r_idx, 10, round(r["import_cost_inr"], 4))

    wb.close()
    return out.getvalue()


def export_pdf_bytes(summary: dict[str, Any], readings: list[dict[str, Any]]) -> bytes:
    out = io.BytesIO()
    doc = SimpleDocTemplate(out, pagesize=letter, title="EcoSync Nexus Report")
    styles = getSampleStyleSheet()
    elements: list[Any] = [
        Paragraph("EcoSync Nexus — Energy & Cost Report (Demo Dataset)", styles["Title"]),
        Paragraph(
            f"Site: <b>{summary['site_name']}</b> | Period: {summary['start_date']} to {summary['end_date']} | TZ: {summary['timezone']}",
            styles["Normal"],
        ),
        Spacer(1, 12),
    ]

    sym = summary["currency_symbol"]
    summary_table = [
        ["Metric", "Value"],
        ["Total Solar Generation", f"{summary['total_solar_kwh']} kWh"],
        ["Total Building Load", f"{summary['total_load_kwh']} kWh"],
        ["Grid Import / Export", f"{summary['total_import_kwh']} kWh / {summary['total_export_kwh']} kWh"],
        ["Peak Building Load", f"{summary['peak_load_kw']} kW"],
        ["Net Energy Charge", f"{sym}{summary['net_amount']}"],
        ["Avoided Carbon", f"{summary['carbon_saved_kg']} kg CO2e"],
    ]
    t = Table(summary_table, colWidths=[220, 260])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0D1627")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    elements.append(t)
    elements.append(Spacer(1, 16))
    elements.append(Paragraph("Latest 20 Intervals (15-min IST)", styles["Heading3"]))

    sample_rows = [["Local IST", "Solar kW", "Load kW", "Import kW", "Export kW", "SoC %"]]
    for r in readings[-20:]:
        sample_rows.append([
            f"{r['local_date']} {r['local_time']}",
            f"{r['solar_kw']:.2f}",
            f"{r['load_kw']:.2f}",
            f"{r['grid_import_kw']:.2f}",
            f"{r['grid_export_kw']:.2f}",
            f"{r['battery_soc_end_pct']:.1f}%",
        ])
    t2 = Table(sample_rows, colWidths=[120, 70, 70, 70, 70, 60])
    t2.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#121E33")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.25, colors.lightgrey),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("PADDING", (0, 0), (-1, -1), 4),
    ]))
    elements.append(t2)
    doc.build(elements)
    return out.getvalue()
