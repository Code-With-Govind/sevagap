# SevaGap — Nandurbar District Public Service Gap Analysis (LGD 486)

SevaGap is a data-bounded public infrastructure analytics platform focused exclusively on **Nandurbar District (Maharashtra, LGD Code 486)** across **6 Talukas** (`Akkalkuwa`, `Akrani`, `Nandurbar`, `Nawapur`, `Shahada`, `Taloda`) and **955 Villages**. It integrates audited datasets across **School Education (UDISE+ 2025-26)**, **Public Healthcare Facilities & Road Proximity**, **Drinking Water (Jal Jeevan Mission)**, **Administrative Sanitation Coverage (SBM-G)**, and **OpenStreetMap Road Networks**.

---

## 🏛️ System Architecture

```
React Frontend (Vite + Tailwind CSS + Recharts + Leaflet)
       │
       ▼ (HTTP / JSON via Axios)
Express.js REST API Server (Node.js MVC on Port 5000)
       │
       ▼ (mysql2 Connection Pool / Audited Processed Store)
MySQL Database (`sevagap_db` on Port 3306) ◄── server/data/processed/ (CSV & JSON)
```

> **Resilient File-Backed Store**: When MySQL is offline, the Express server reads directly from the audited datasets in `server/data/processed/`, ensuring full data parity (`dataStatus: 'AUDITED_PROCESSED'`).

---

## 📂 Project Directory Structure

```
sevagap/
├── public/                 # Static public assets
├── src/                    # Frontend source code (React 19 + Vite 8)
│   ├── components/
│   │   ├── charts/         # DistrictComparisonChart, ReusableBarChart, ReusablePieChart
│   │   ├── common/         # SummaryCard, PercentageIndicator, SectionHeader
│   │   ├── dashboard/      # HealthcareMap (Leaflet GIS — strictly 4 mapped facilities)
│   │   └── layout/         # Navbar (6 clean items), Footer, Layout shell
│   ├── data/
│   │   ├── aboutData.js    # 8 standardized About sections + official links + caveats
│   │   └── nandurbarData.js # Audited Nandurbar static mirror (when backend is offline)
│   ├── pages/
│   │   ├── Home.jsx        # Nandurbar Overview, 6-taluka ranking, Sanitation & Roads sections
│   │   ├── DistrictAnalysis.jsx # Taluka spotlight, Sanitation block data & 955-Village Explorer
│   │   ├── Education.jsx   # UDISE+ 2025-26: 2,099 schools, 795 matched vs 160 unmatched villages
│   │   ├── Healthcare.jsx  # 16 validated records clearly separated from 4 mapped coordinates
│   │   ├── DrinkingWater.jsx # District-level JJM summary (3,009 habitations, 6 coverage buckets)
│   │   └── About.jsx       # Methodology, official links & audited data limitations
│   ├── services/api.js     # Centralized Axios client
│   └── App.jsx             # React Router v7 routes (/district-analysis & /taluka-analysis)
│
├── server/                 # Backend REST API Engine (Node.js + Express)
│   ├── data/processed/     # Audited CSV & JSON datasets for Nandurbar (6 Talukas, 955 Villages)
│   ├── config/db.js        # MySQL connection pool
│   ├── controllers/        # Standardized JSON handlers
│   ├── database/
│   │   ├── schema.sql      # Schema for sevagap_db (districts, talukas, villages, water buckets, etc.)
│   │   ├── seed.sql        # Baseline SQL record for Nandurbar (LGD 486)
│   │   ├── seedNandurbar.js # Full CSV/JSON importer + DB count validator
│   │   └── initDb.js       # Schema migration + full import + count verification runner
│   ├── middleware/         # errorHandler.js, validator.js
│   ├── models/             # MySQL queries & processed data loaders
│   ├── routes/             # REST endpoints
│   ├── services/dataStore.js # Processed CSV/JSON loader
│   ├── utils/csvParser.js  # Zero-dependency RFC-4180 CSV parser
│   └── testEndpoints.js    # Automated 21-check API & count verification suite
```

---

## ⚡ Quick Start Guide

### 1. Frontend & Backend Dependencies
```powershell
npm install
npm install --prefix server
```

### 2. Import Audited Nandurbar Data into Local MySQL (`sevagap_db`)
Ensure MySQL is running and your local credentials are configured in `server/.env` (see `server/.env.example`):

> **Non-Destructive Migration & Controlled Seeding Safety:**
> - `npm run db:init` executes strictly **non-destructive** `CREATE TABLE IF NOT EXISTS` plus full `INFORMATION_SCHEMA` column checks across all **10 project tables**, using **neutral nullable/zero/`'UNKNOWN'` defaults** (never applying Nandurbar numbers to legacy rows) and upgrading any legacy `ON DELETE CASCADE` foreign keys to `ON DELETE RESTRICT`.
> - `npm run db:seed -- --confirm-replace-dataset` is **explicitly opt-in**. It UPSERTs the verified `nandurbar` district (LGD 486) and 6 talukas, replaces ONLY managed child dataset rows matching `(district_id = 'nandurbar' AND data_status IN ('AUDITED_PROCESSED', 'PLACEHOLDER')) OR data_status = 'PLACEHOLDER'` (preserving any custom user rows), verifies all DB counts **before** `COMMIT` (rolling back on any mismatch), and only cleans up legacy `PLACEHOLDER` parent districts that have zero remaining child rows.

```powershell
# Step 1: Non-destructive schema creation & additive column migration
cd server
npm run db:init

# Step 2: Explicitly controlled project dataset import & row-count verification
npm run db:seed -- --confirm-replace-dataset
```
*(Running `npm run db:seed` without `--confirm-replace-dataset` safely aborts without modifying any data.)*

### 3. Start Servers Locally
```powershell
# Terminal 1 (Backend on port 5000):
cd server; npm start

# Terminal 2 (Frontend on port 5173):
npm run dev
```

---

## 📡 REST API Reference

| Category | HTTP Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Health** | `GET` | `/api/health` | Service and MySQL connectivity status |
| **District** | `GET` | `/api/districts` | Nandurbar district baseline (LGD 486) |
| **District** | `GET` | `/api/districts/nandurbar` | Nandurbar district record (returns 404 for other districts) |
| **Talukas** | `GET` | `/api/districts/talukas` | All 6 Nandurbar talukas ranked by Relative Gap Index |
| **Talukas** | `GET` | `/api/districts/talukas/:talukaId` | Single taluka profile (`akrani`, `akkalkuwa`, etc.) |
| **Villages** | `GET` | `/api/districts/villages` | Filterable 955-village education matching records (`?taluka=&search=&matched=`) |
| **Education** | `GET` | `/api/education` | 2,099 schools, 795 matched vs 160 unmatched villages & taluka gaps |
| **Healthcare** | `GET` | `/api/healthcare` | Full 16 validated records + 4 mapped facilities |
| **Healthcare** | `GET` | `/api/healthcare/facilities` | Strictly the 4 coordinate-bearing mapped facilities |
| **Water** | `GET` | `/api/water` | District-level JJM summary (3,009 habitations, 6 buckets) |
| **Dashboard** | `GET` | `/api/analytics/dashboard` | Combined KPI cards, Sanitation & OSM Transportation summaries |
| **Comparison** | `GET` | `/api/analytics/district-comparison` | 6-taluka Relative Education Gap comparison |
| **Sanitation** | `GET` | `/api/analytics/sanitation` | 6-block Phase-I & Phase-II IHHL administrative coverage |
| **Transport** | `GET` | `/api/analytics/transportation` | 8 OSM road classes & documented 2,501.46 vs 2,501.49 km discrepancy |

### Verification Tests
```powershell
cd server; npm test
```

---

## ⚠️ Documented Data Integrity & Limitations

1. **Education Record Matching:** 1,897 rural records match 795 of 955 villages; 160 villages have 0 matched records and 202 urban records lack `villagecode`. *0 matched records reflects matching only, not absence of nearby physical schools.*
2. **Healthcare Coordinates:** Only 4 of 16 validated directory records carry coordinates; 12 lack coordinates (75%), and 0 have official taluka assignments.
3. **Drinking Water Granularity:** Available strictly at district summary level (3,009 habitations, 10 non-PWS, 361,645 households, ~68.66% reported connections). No taluka or village water estimates are fabricated.
4. **Sanitation Coverage:** Reported 100% administrative coverage includes Phase-I community toilets (2,051 HH) and does not verify daily usage or maintenance.
5. **OSM Road Network Discrepancy:** Category summary CSV totals sum to `2,501.49 km`, whereas the master feature and proximity audit reports cite `2,501.46 km` across 7,434 OSM source records (0.03 km rounding variance). Not split by taluka due to missing boundary polygons.
