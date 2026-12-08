Handoff for `/Users/vanosski/Main/Projects/coe/statistics` — refresh this file when pipeline totals, git HEAD, or major UI/auth behavior changes.

---

### 1. Workspace & Data Pipeline

- **Primary source of truth**: [master_database.csv](master_database.csv) — **header + 623 players**. **CRLF** line endings; preserve them when editing by hand (Python often writes LF and creates noisy diffs).
  - Column order: `Server, Player Name, Troop (7), Infantry (7), Cav (7), Archer (7), Siege (7), Lethal %` (**Cav before Archer** in CSV; companion xlsx uses Archer before Cav).
- **After any `master_database.csv` edit** (order matters):

  1. `python3 build_json.py` → `src/data/players.json`, `public_players.json`, `kingdoms.json` (linear power: `calc_guard_power`, `calc_unit_power` with `0.6×` Archer / `0.4×` Cav+Siege Lethal).
  2. `python3 sync_to_supabase.py` → upsert `players_detailed` (needs `.env`: `VITE_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
  3. `npm run build` → `tsc -b` + Vite bundle.
  4. `git commit` / `git push` — **only when the user asks**.

- **Supabase**: upsert `on_conflict=name,server` — **never deletes**. Prune stale rows manually (`db_set - local_set`).
- **Aligned totals**: **623 players** across master CSV, JSON, and Supabase (after last sync). Per-KD counts unchanged unless a kingdom import lands: K27 41, K294 40, K159 39, K197 32, K191/K43 31, K170 25, K83/K60/K51/K88/K176/K57/K48 24, K138/K296 23, K59 21, K91/K292/K162 20, K116 19, K166/K267 18, K212 17, K282 16, K336 1.

**Recent local data fix (may be uncommitted)**: K159 `(SEA)AreckiA` lethal **28% → 24%** in `master_database.csv` + `K159.csv`; JSON rebuilt and Supabase upserted in session.

---

### 2. Frontend, Auth & Local Dev

| Piece | Role |
|--------|------|
| [src/App.tsx](src/App.tsx) | `public_players.json` initially; full data when `hasFullAccess` (Supabase merge if approved, else dev bypass → `players.json`). |
| [src/contexts/AuthContext.tsx](src/contexts/AuthContext.tsx) | `isApproved`, `hasFullAccess`, `localDevFullAccess`; session/approval with timeouts. |
| [src/lib/localDevAccess.ts](src/lib/localDevAccess.ts) | `import.meta.env.DEV` only. `VITE_DEV_FULL_ACCESS=true` or `?dev_key=` matching `VITE_LOCAL_DEV_KEY` in `.env.local`. |
| [src/components/HomePage.tsx](src/components/HomePage.tsx) | Main landing: hero KPIs + Compare/Kingdoms/Table, Top 5 attack (4 unit types), Top 5 guards, kingdom grid. Dev-only power distribution chart. Styles: [src/index.css](src/index.css) `.home-*`. |
| [src/components/KingdomGrid.tsx](src/components/KingdomGrid.tsx) | Kingdom cards; **K292** grayscale + red/orange “ON VACATION” stamp (overlay outside grayscale layer). |
| [src/utils/kingdomRanking.ts](src/utils/kingdomRanking.ts) | `KINGDOM_CONFIGS` (`redSkills`, badges, civil war flags); `getDynamicTier` / ranked kingdom list. |
| [.agents/skills/combined-kd-sheet/SKILL.md](.agents/skills/combined-kd-sheet/SKILL.md) | PNG/HTML ranking sheets from `players.json`. |

**Production**: no dev bypass; guests use summaries + login for gated views. **Dev**: `.env.local` with `VITE_DEV_FULL_ACCESS=true` → header badge “Local dev • full data”.

---

### 3. External & Side Files

- `~/Downloads/Last Land Data.xlsx` — `Database` sheet, 45 cols, quadratic powers, sort-proof literals in D–I (see GUIDE.md). **623** data rows + Theoretical Max at row 2.
- Optional KD CSVs in repo root (e.g. `K159.csv`, `K296.csv`) for imports; not all are tracked in git.
- `generate_kd_images.py` — local ranking PNG helper (untracked).
- Ranking PNGs: `K159_*`, `K296_*` (workspace / Desktop); generator historically `/tmp/gen_kd_sheets.py`.
- CJK fonts: `STHeiti Medium.ttc` → `Arial Unicode.ttf` → `Apple Symbols.ttf` (no PingFang on this machine).
- **Open discrepancy**: K212 `(BYA)你没逝吧·猩` — `??` in master for some Siege/bless fields vs `0.0` in xlsx (not fixed unless requested).

---

### 4. Git & Deploy

- **Remote `main` (last known push)**: `ba0a1e1` — local-only full-access bypass, K292 vacation card, removed obsolete import CSV/scripts from repo.
- **Typical unpushed local work** (check `git status`): HomePage/index.css hero + Top 5 layout, `master_database.csv` / JSON from AreckiA lethal, `GUIDE.md` / this file.
- Live site stale after push → host deploy lag; run `npm run build` on CI/Vercel as configured.

---

### 5. Quick Commands

```bash
npm run dev          # http://127.0.0.1:5173 — use .env.local for full data without login
python3 build_json.py && python3 sync_to_supabase.py
npm run build
```