"""Local chronological demand forecasting (STL-week baseline + ridge regression) and reproducible anomaly rules."""
from __future__ import annotations

import math
from typing import Any

from app.models import TelemetryInterval


def _solve_linear_system(a: list[list[float]], b: list[float]) -> list[float]:
    """Gaussian elimination with partial pivoting for small ridge regression systems."""
    n = len(b)
    mat = [row[:] + [b[i]] for i, row in enumerate(a)]
    for col in range(n):
        pivot = max(range(col, n), key=lambda r: abs(mat[r][col]))
        mat[col], mat[pivot] = mat[pivot], mat[col]
        diag = mat[col][col]
        if abs(diag) < 1e-10:
            continue
        for j in range(col, n + 1):
            mat[col][j] /= diag
        for r in range(n):
            if r != col and abs(mat[r][col]) > 1e-12:
                factor = mat[r][col]
                for j in range(col, n + 1):
                    mat[r][j] -= factor * mat[col][j]
    return [mat[i][n] for i in range(n)]


def _features_for_step(
    hour: int,
    weekday: int,
    temp_c: float,
    irradiance_wm2: float,
    lag_24: float,
    lag_168: float,
) -> list[float]:
    angle = 2.0 * math.pi * hour / 24.0
    is_weekend = 1.0 if weekday >= 5 else 0.0
    return [
        1.0,
        math.sin(angle),
        math.cos(angle),
        is_weekend,
        temp_c / 40.0,
        irradiance_wm2 / 1000.0,
        lag_24,
        lag_168,
    ]


def _fit_ridge(xs: list[list[float]], ys: list[float], l2: float = 1.0) -> list[float]:
    d = len(xs[0])
    xtx = [[0.0 for _ in range(d)] for _ in range(d)]
    xty = [0.0 for _ in range(d)]
    for row, y in zip(xs, ys):
        for i in range(d):
            xty[i] += row[i] * y
            for j in range(d):
                xtx[i][j] += row[i] * row[j]
    for i in range(1, d):
        xtx[i][i] += l2
    return _solve_linear_system(xtx, xty)


def _predict(weights: list[float], feat: list[float]) -> float:
    return max(0.05, sum(w * v for w, v in zip(weights, feat)))


def _metrics(actuals: list[float], preds: list[float]) -> dict[str, float]:
    if not actuals:
        return {"mae_kw": 0.0, "rmse_kw": 0.0, "mape_pct": 0.0}
    n = len(actuals)
    abs_err = [abs(a - p) for a, p in zip(actuals, preds)]
    sq_err = [(a - p) ** 2 for a, p in zip(actuals, preds)]
    pct_err = [abs(a - p) / max(0.1, a) * 100.0 for a, p in zip(actuals, preds)]
    return {
        "mae_kw": round(sum(abs_err) / n, 3),
        "rmse_kw": round(math.sqrt(sum(sq_err) / n), 3),
        "mape_pct": round(sum(pct_err) / n, 2),
    }


def generate_demand_forecast(intervals: list[TelemetryInterval], horizon_hours: int = 24) -> dict[str, Any]:
    """
    Train strictly on chronological prefix prior to holdout/forecast origin.
    Evaluate last 7 days (168h) holdout when >= 21 days exist; document fallback when history < 7 days.
    """
    ordered = sorted(intervals, key=lambda r: r.timestamp_utc)
    if len(ordered) < 168 + 24:
        # Documented fallback for sparse/short history: hour-of-day rolling average
        by_hour: dict[int, list[float]] = {h: [] for h in range(24)}
        for r in ordered:
            by_hour[r.timestamp_utc.hour].append(r.building_load_kw)
        overall = sum(r.building_load_kw for r in ordered) / max(1, len(ordered))
        series = []
        last_ts = ordered[-1].timestamp_utc if ordered else None
        for step in range(1, horizon_hours + 1):
            h = ((last_ts.hour if last_ts else 0) + step) % 24
            vals = by_hour[h]
            pred = round(sum(vals) / len(vals), 2) if vals else round(overall, 2)
            series.append({"step_hour": step, "baseline_kw": pred, "regression_kw": pred})
        return {
            "mode": "insufficient_history_fallback",
            "fallback_reason": "Fewer than 192 hourly intervals available; using hour-of-day mean fallback.",
            "history_hours": len(ordered),
            "holdout_hours": 0,
            "baseline_metrics": {"mae_kw": 0.0, "rmse_kw": 0.0, "mape_pct": 0.0},
            "regression_metrics": {"mae_kw": 0.0, "rmse_kw": 0.0, "mape_pct": 0.0},
            "forecast": series,
        }

    holdout_len = min(168, len(ordered) // 5)
    train_end = len(ordered) - holdout_len

    # Build lagged design matrix strictly from indices >= 168 and < train_end
    train_x: list[list[float]] = []
    train_y: list[float] = []
    for i in range(168, train_end):
        cur = ordered[i]
        train_x.append(
            _features_for_step(
                cur.timestamp_utc.hour,
                cur.timestamp_utc.weekday(),
                cur.temp_c,
                cur.irradiance_wm2,
                ordered[i - 24].building_load_kw,
                ordered[i - 168].building_load_kw,
            )
        )
        train_y.append(cur.building_load_kw)

    weights = _fit_ridge(train_x, train_y, l2=1.5)

    holdout_actual: list[float] = []
    holdout_base: list[float] = []
    holdout_reg: list[float] = []
    holdout_points: list[dict[str, Any]] = []

    for i in range(train_end, len(ordered)):
        cur = ordered[i]
        lag_24 = ordered[i - 24].building_load_kw
        lag_168 = ordered[i - 168].building_load_kw
        feat = _features_for_step(
            cur.timestamp_utc.hour,
            cur.timestamp_utc.weekday(),
            cur.temp_c,
            cur.irradiance_wm2,
            lag_24,
            lag_168,
        )
        reg_pred = _predict(weights, feat)
        base_pred = max(0.05, lag_168)
        holdout_actual.append(cur.building_load_kw)
        holdout_base.append(base_pred)
        holdout_reg.append(reg_pred)
        if i >= len(ordered) - min(48, holdout_len):
            holdout_points.append({
                "timestamp_utc": cur.timestamp_utc.isoformat(),
                "actual_kw": round(cur.building_load_kw, 2),
                "baseline_kw": round(base_pred, 2),
                "regression_kw": round(reg_pred, 2),
            })

    # Refit on all available history up to forecast origin for future horizon
    full_x = list(train_x)
    full_y = list(train_y)
    for i in range(train_end, len(ordered)):
        cur = ordered[i]
        full_x.append(
            _features_for_step(
                cur.timestamp_utc.hour,
                cur.timestamp_utc.weekday(),
                cur.temp_c,
                cur.irradiance_wm2,
                ordered[i - 24].building_load_kw,
                ordered[i - 168].building_load_kw,
            )
        )
        full_y.append(cur.building_load_kw)
    final_weights = _fit_ridge(full_x, full_y, l2=1.5)

    # Forecast forward using only values available at or before forecast origin
    forecast_series: list[dict[str, Any]] = []
    predicted_buffer = [r.building_load_kw for r in ordered]
    last_ts = ordered[-1].timestamp_utc
    from datetime import timedelta

    for step in range(1, horizon_hours + 1):
        ts = last_ts + timedelta(hours=step)
        idx = len(predicted_buffer)
        lag_24 = predicted_buffer[idx - 24]
        lag_168 = predicted_buffer[idx - 168]
        # Simple seasonal solar/temp prior by hour of day (no future actuals!)
        hour = ts.hour
        irr_prior = max(0.0, 880.0 * math.sin(math.pi * (hour - 6) / 12.0)) if 6 <= hour <= 18 else 0.0
        temp_prior = 22.0 + 6.0 * math.sin(math.pi * (hour - 8) / 12.0)
        feat = _features_for_step(hour, ts.weekday(), temp_prior, irr_prior, lag_24, lag_168)
        reg_kw = round(_predict(final_weights, feat), 2)
        base_kw = round(max(0.05, lag_168), 2)
        solar_kw = round(max(0.0, (ordered[-1].solar_kw if step == 1 else 0.0) * 0.2 + irr_prior / 1000.0 * max(r.solar_kw for r in ordered[-24:])), 2)
        predicted_buffer.append(reg_kw)
        forecast_series.append({
            "step_hour": step,
            "timestamp_utc": ts.isoformat(),
            "baseline_kw": base_kw,
            "regression_kw": reg_kw,
            "solar_forecast_kw": solar_kw,
        })

    return {
        "mode": "chronological_holdout_evaluated",
        "fallback_reason": None,
        "history_hours": len(ordered),
        "holdout_hours": holdout_len,
        "baseline_metrics": _metrics(holdout_actual, holdout_base),
        "regression_metrics": _metrics(holdout_actual, holdout_reg),
        "holdout_comparison": holdout_points,
        "forecast": forecast_series,
    }


def detect_anomalies_from_history(intervals: list[TelemetryInterval], site_id: str) -> list[dict[str, Any]]:
    """
    Reproducible statistical rule:
    1) Same-hour 14-day rolling z-score >= 2.6 on building_load_kw.
    2) Daytime solar underperformance when irradiance >= 500 W/m2 and solar_kw < 0.25 * max_solar.
    """
    ordered = sorted(intervals, key=lambda r: r.timestamp_utc)
    if len(ordered) < 24 * 14:
        return []

    findings: list[dict[str, Any]] = []
    max_solar = max((r.solar_kw for r in ordered), default=1.0)
    recent_window = ordered[-24 * 7 :]

    for item in recent_window:
        same_hour_hist = [
            r.building_load_kw
            for r in ordered[-24 * 21 : -24 * 7]
            if r.timestamp_utc.hour == item.timestamp_utc.hour
        ]
        if len(same_hour_hist) >= 7:
            mean = sum(same_hour_hist) / len(same_hour_hist)
            var = sum((x - mean) ** 2 for x in same_hour_hist) / len(same_hour_hist)
            std = max(0.15, math.sqrt(var))
            z = (item.building_load_kw - mean) / std
            if z >= 2.6:
                findings.append({
                    "site_id": site_id,
                    "timestamp_utc": item.timestamp_utc,
                    "severity": "critical" if z >= 3.5 else "warning",
                    "title": f"Unusual Load Spike ({item.building_load_kw:.2f} kW vs {mean:.2f} kW baseline)",
                    "rule_name": "same_hour_zscore_gt_2.6",
                    "evidence_json": {
                        "rule": "z = (observed - 14d_same_hour_mean) / max(0.15, std) >= 2.6",
                        "observed_kw": round(item.building_load_kw, 2),
                        "baseline_mean_kw": round(mean, 2),
                        "baseline_std_kw": round(std, 2),
                        "z_score": round(z, 2),
                        "explanation": f"Load exceeded 14-day same-hour mean by {z:.2f} standard deviations.",
                    },
                })
                if len(findings) >= 4:
                    break

        if item.irradiance_wm2 >= 550 and max_solar > 1.0 and item.solar_kw < 0.25 * max_solar:
            findings.append({
                "site_id": site_id,
                "timestamp_utc": item.timestamp_utc,
                "severity": "warning",
                "title": f"PV Inverter Derating ({item.solar_kw:.2f} kW at {item.irradiance_wm2:.0f} W/m²)",
                "rule_name": "irradiance_solar_mismatch",
                "evidence_json": {
                    "rule": "irradiance >= 550 W/m2 AND solar_kw < 0.25 * peak_solar",
                    "observed_solar_kw": round(item.solar_kw, 2),
                    "irradiance_wm2": round(item.irradiance_wm2, 1),
                    "expected_min_kw": round(0.25 * max_solar, 2),
                    "explanation": "Solar output dropped below 25% of site peak despite high solar irradiance.",
                },
            })
            if len(findings) >= 5:
                break

    return findings
