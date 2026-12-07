---
name: combined-kd-sheet
description: Generate a clean white-background combined player power ranking PNG image, standalone HTML table, and markdown artifact for any two or more kingdoms from src/data/players.json.
---

# Combined Kingdom Power Sheet Skill

Use this skill whenever the user asks to generate a combined ranking picture (PNG), HTML table, or reference sheet for two or more kingdoms (e.g., `K132 + K83`, `K60 + K132`, etc.).

## Steps

1. **Load Data**: Read `src/data/players.json` and filter players whose `server` matches the requested kingdoms (e.g., `['K132', 'K83']`).
2. **Sort**: Sort descending by `total_pow`.
3. **Generate Standalone HTML**:
   - Write `<kd1>_<kd2>_combined.html` in the workspace root.
   - Use a clean white background (`#ffffff`), subtle borders (`#e2e8f0`), distinct pastel server pills, and columns: `S.No`, `Server`, `Player Name`, `Total Power`.
4. **Generate High-Resolution PNG**:
   - Use Python `PIL` (`Image`, `ImageDraw`, `ImageFont`) with system CJK-capable fonts (`/System/Library/Fonts/PingFang.ttc` fallback).
   - Use a 2-column white-background card layout (`W = 1200`), `S.NO`, `KD` pill, `PLAYER NAME`, and `POWER`.
   - **Design & Color Coding**:
     - Clean white background (`#ffffff`), soft card borders (`#e2e8f0`), and **color-coded rows**:
       - Top 3 rows get subtle medal row tints + left accent bars: Gold (`#fefce8` / `#eab308`) for #1, Silver (`#f1f5f9` / `#64748b`) for #2, Bronze (`#fff7ed` / `#ea580c`) for #3.
       - Remaining rows alternate `#ffffff` and `#f8fafc` with a subtle metric-colored left accent bar and tier-colored power badges (`S++` crimson, `S+` amber, `S` emerald, `A` blue, `B/C/D` slate/purple).
     - Distinct pastel kingdom pills for each kingdom (e.g., `#dbeafe` / `#1d4ed8`, `#dcfce7` / `#15803d`, `#fce7f3` / `#be185d`, `#fef3c7` / `#b45309`).
     - Metric-themed header accent bar: Slate/Indigo (`#1e293b`) for Total Power, Emerald (`#047857`) for Archer, Amber (`#b45309`) for Cavalry, Crimson (`#be123c`) for Siege.
   - Save to:
     - `<kd1>_<kd2>_<metric>.png` (workspace root)
     - `/Users/vanosski/Desktop/<kd1>_<kd2>_<metric>.png`
     - `<appDataDir>/brain/<conversation-id>/<kd1>_<kd2>_<metric>.png`
5. **Create User-Facing Artifact**:
   - Write `<kd1>_<kd2>_ranking.md` in the artifact directory embedding the PNG and full markdown table.
