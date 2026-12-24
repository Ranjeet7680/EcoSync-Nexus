# EcoSync Nexus demo data

Nexora Team, led by Ranjeet Kumar

This is a synthetic dataset for software demonstrations and tests. All sites, readings, tariffs and events are fictional. These figures are unsuitable for customer billing or equipment control.

## Quick start

For a frontend preview, load EcoSync_Nexus_Demo.json. Start with default_site_id and find the matching item in sites. Use its snapshot for the live cards, summary for cost and grid independence, devices for the controls, previous_day_hourly for the chart, and daily for the date filters. Use forecast_hourly for the following day's forecast. The root notifications and scenarios arrays reference devices by ID.

For a backend, open EcoSync_Nexus_Demo.sqlite read-only or import the CSV tables into a separate demo database. The files contain overlapping copies of the data. Choose one input for each table to avoid double counting.

## What the dates mean

- Historical readings cover 25 September through 23 December 2026 in Asia/Kolkata (UTC+05:30). Each site has 90 complete days of 96 readings. Each timestamp is the start of a 15-minute interval.
- The independent dashboard snapshot represents noon on 24 December 2026 IST. Use this as the initial state of a simulation. Do not add it to the historical billing totals.
- The 24 December forecast copies the same local hour on 17 December. It is a simple baseline. The 17–23 December holdout MAE compares hourly load with the corresponding hours from 10–16 December. It is a simulation metric.
- Test scenarios replace the live state while open. In particular the water pump test uses 4 kW of solar generation in its own scenario.

## File guide

| CSV table | Records | Meaning |
| --- | ---: | --- |
| sites | 3 | Site IDs, currency, solar capacity, battery limits and time zone |
| devices | 48 | 14 load channels, one solar inverter and one battery per site |
| dashboard_snapshot | 3 | Frozen power readings, battery charge and calculated summary metrics |
| readings_15min | 25,920 | Meter balance, battery, sampled weather, electrical readings and energy costs |
| device_loads_15min | 362,880 | Power draw by device or group, excluding solar and battery flows |
| daily | 270 | Energy totals, peak load and the energy charge by day and site |
| forecast_hourly | 72 | Hourly load and generation baseline for each site |
| tariffs | 4 | Example energy prices with start minute inclusive and end minute exclusive |
| notifications | 3 | Example messages linked to the current site and device |

scenarios.json contains independent EV, solar pump and connectivity tests. The SQLite scenarios table stores the same records in definition_json. The microgrid is a separate fictional community. The home and office are not parts of its totals. Aggregated circuits within the community count as individual monitored channels.

## Calculations

- All power values use kW. Multiply the average power by 0.25 hours to get interval energy in kWh. Sum energy across intervals. For power, use an average or a peak.
- Solar generation plus grid imports and battery discharge equals load plus battery charging and exports. Grid import and export are separate, nonnegative fields. Battery charge and discharge are AC-side power.
- Battery capacity limits are 15% to 95%. Both charge and discharge efficiency are 95%. Each history starts at 52%. battery_soc_end_pct is the state of charge at the end of the interval.
- The sum of device_loads_15min.power_kw for a site and time equals readings_15min.load_kw. Filter devices to role = 'load' when totaling snapshot demand. A battery's snapshot_kw is positive when charging. Solar output is generation.
- The illustrative import tariff is ₹5 per kWh from 10 PM to 6 AM, ₹7 from 6 AM to 6 PM, and ₹9 from 6 PM to 10 PM. Assume zero credit for exports. Exclude fixed charges and taxes. Retain unrounded interval costs and round the combined amount for display.
- The December estimate divides 1–23 December import costs by 23 and multiplies by 31. The grid independence figure uses 100 × (1 − total imports / total load) over the last 30 complete days. It assumes that only solar charges the battery.

## Example query

Run this against the supplied SQLite database to build a daily chart for the home.

```sql
SELECT local_date, load_kwh, solar_kwh, imported_kwh, exported_kwh,
       ROUND(import_cost_inr, 2) AS energy_charge_inr
FROM daily
WHERE site_id = 'home'
ORDER BY local_date;
```

For the Antigravity workflow, extract the package contents into data/demo inside the app and paste the text in Antigravity_import.txt into the agent.
