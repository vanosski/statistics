# Last Land Statistics Tracker

A web dashboard for tracking, benchmarking, and comparing player and kingdom combat statistics across **Last Land** servers.

## Features

- **Overview & Leaderboards:** Top 5 Attack Power rankings across Total, Archer, Cavalry, and Siege with relative power bars and tier badges (`S++` to `D`).
- **KD Benchmarks & Graphs:**
  - Tier Distribution & Whale Concentration
  - Kingdom Strength & Top 10 Power comparisons
  - Troop Specialization Breakdown (100% Stacked)
  - Attack Power Drop-off Curve (Top to Bottom)
- **Kingdom Cards:** Per-kingdom summaries, Red Skills badges, and War of Conquest (WoC) leaders.
- **Player Compare:** Side-by-side radar and bar chart comparisons across 35+ troop and unit attributes.
- **Complete Player Table:** Searchable, filterable, and sortable roster with column-group tabs (`All`, `Overview`, `Troop`, `Infantry`, `Cavalry`, `Archer`, `Siege`).
- **Civil War Suite:** Rally and faction power analysis tools.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Chart.js (`react-chartjs-2`), Lucide Icons
- **Backend / Auth:** Supabase
- **Data Pipeline:** Python (`build_json.py`, `sync_to_supabase.py`)

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the dev server:**
   ```bash
   npm run dev -- --port 5173
   ```

3. **Build for production:**
   ```bash
   npm run build
   ```

## Data Pipeline

Player stats are maintained in `master_database.csv`:

1. **Rebuild frontend JSON files:**
   ```bash
   python3 build_json.py
   ```
   Generates `src/data/players.json`, `src/data/public_players.json`, and `src/data/kingdoms.json`.

2. **Sync to Supabase:**
   ```bash
   python3 sync_to_supabase.py
   ```

## Branches

- **`main`:** Production branch with Supabase authentication (deployed on Vercel).
- **`demo`:** Login-free demo branch loading directly from bundled JSON data (deployed on Cloudflare Pages).
