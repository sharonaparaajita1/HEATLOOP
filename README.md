# HEATLOOP

**Circular Heat & Water Resource Optimization for Sustainable AI Infrastructure**

HEATLOOP is a deterministic, **non-AI** engineering simulation and constrained multi-objective optimization platform for sustainable data centers. All calculations, recommendations, and trade-off analyses are produced using physical equations, closed-loop mass balance rules, and explicit optimization constraints—without LLMs, chatbots, or machine learning.

## Runtime Note

This interactive web application implements the full HEATLOOP engineering architecture directly in **React 19 + TypeScript + Vite + Tailwind CSS v4**, with **Recharts** for interactive visualizations, **jsPDF + jspdf-autotable** for real downloadable PDF reports, and persistent browser **`localStorage`** for simulation history, user configurations, alert thresholds, and sensor readings (no external database or Python server required).

## Key Modules

1. **Platform Home** — Architectural overview with live calculated facility metrics.
2. **Overview Dashboard** — 12 interconnected KPIs, 8 interactive charts, Daily/Weekly/Monthly/Yearly filters, optimization comparisons, alerts, and recent runs.
3. **Thermal Intelligence** — Non-double-counted server/GPU power model, `Q = m·Cp·ΔT` mass flow rates, deterministic rack-level heatmap, and hotspot alerts.
4. **Waste Heat Recovery** — Temperature-grade adjustment, heat exchanger effectiveness, equipment capacity cap, storage buffering, external demand gating, and 6 reuse applications.
5. **Adaptive Cooling Optimization** — Compares Conventional Air, Hybrid, Direct-to-Chip Liquid, and Single-Phase Immersion cooling with ambient COP derating and priority-weighted scoring.
6. **Circular Water Management** — Strict closed-loop mass balance (`Top-Up + Reused = Demand`), evaporation/leakage/treatment loss breakdown, WUE, and shortage simulation.
7. **Energy Intelligence** — IT/cooling/pump/auxiliary load split, on-site solar offset, green grid PPA share, deterministic 24-hour curve, and electricity expenditure.
8. **Environmental Impact** — Scope 2 electricity emissions, water treatment embodied carbon, and toggleable non-double-counted displaced heating fuel credit.
9. **Whole-System Optimization Engine** — Discrete cooling technology sweep + bounded adaptive coordinate descent with hard constraint penalty barrier, Pareto frontier plotting, compliance matrix, and variable deltas.
10. **What-If Scenario Simulator** — 8 ready-made stress scenarios and an isolated sandbox that never modifies the baseline until promoted.
11. **Interactive 2D Digital Twin** — Click-to-inspect SVG schematic showing live power, heat, and water states.
12. **Sustainability Benchmarking** — Radar and table comparison against cited external standards (Uptime Institute, EU Code of Conduct, ASHRAE TC 9.9, EU Climate Neutral Data Centre Pact).
13. **Infrastructure Audit** — Automated 6-domain diagnostic with quantified wastage and downloadable reports.
14. **Live Monitoring** — Deterministic Simulation Mode (labeled `SIMULATED`) and manual ESP32 JSON/form Sensor Mode (honestly indicates when no hardware is connected).
15. **Alerts & Warnings** — Rule-based monitoring with customizable thresholds.
16. **Reports & Analytics** — Downloadable PDF reports and CSV exports (metrics, 24-hour profile, configuration template).
17. **Simulation History** — Search, filter, side-by-side compare, reopen, and confirmed delete.
18. **Settings** — Dark/light theme, unit conversions (kW/MW, °C/°F, L/m³), tariffs, emission factors, optimization weights, and CSV import.

## Governing Equations

- **Thermal Load:** `Q_th = 0.985 × P_IT`
- **Mass Flow Rate:** `ṁ = Q_th / (C_p × ΔT)` (`Cp_air = 1.005 kJ/kg·K`, `Cp_water = 4.186 kJ/kg·K`)
- **Recovered Heat:** `Q_rec = min(C_rec, Q_th × f_grade × η_capture × ε_HEX)`
- **Water Reuse Ratio:** `Reused / Total Cooling Demand × 100`
- **Water Mass Balance:** `Freshwater Top-Up = Total Cooling Demand − Reused Water` (residual `< 0.01 L/day`)
- **PUE:** `Total Facility Energy / IT Equipment Energy`
- **WUE:** `Net Freshwater Consumption / IT Equipment Energy`
- **Carbon Emissions:** `Non-Renewable Grid kWh × Grid Emission Factor + Water Treatment Embodied Carbon [− Displaced Heating Credit]`

## Assumptions & Limitations

- Calculations are deterministic engineering approximations intended for feasibility analysis, education, and hackathon prototyping rather than certified mechanical-room CFD or ASHRAE commissioning.
- The demo dataset represents a synthetic reference facility and is explicitly labeled as `Demo / Simulated Data`.
- ESP32 integration is provided as a manual JSON/form payload interface because browsers in a sandbox cannot open raw serial/MQTT sockets directly without a local gateway.
- Run locally via `npm install && npm run dev`, and build via `npm run build`.
