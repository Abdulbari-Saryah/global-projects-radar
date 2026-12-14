# Global Projects Radar — Antigravity Workspace Guide

This repository (`Abdulbari-Saryah/global-projects-radar`) is the standalone **IBM Carbon Design System v11** web application and live database published at:
- **Live Site:** `https://abdulbari-saryah.github.io/global-projects-radar/` (Default language: Simplified Chinese `zh`; supports `AR`, `ZH`, `EN`)

## Repository Structure
- `index.html`, `css/carbon.css`, `js/config.js`, `js/analytics.js`, `js/i18n.js`, `js/app.js`: Trilingual frontend (`zh-CN` default, `ar` RTL, `en` LTR), Umami Cloud analytics (`umamiWebsiteId` in `js/config.js`), live local-date countdowns, sorting/filtering, CSV export, and shareable URLs.
- `data/projects.json` & `data/meta.json`: Master trilingual dataset (`212` opportunities across `12` target markets and `9` engineering sectors).
- `scripts/update_weekly.py`: Weekly CSV-to-JSON updater (`python scripts/update_weekly.py --csv <path> [--push]`).
- `fonts/` & `assets/`: Self-hosted `Cairo` `.woff2` fonts (no Google Fonts) and header/hero logos.

## Target Markets (12) & Engineering Sectors (9)
- **Markets:** `SA` (Saudi Arabia), `AE` (UAE), `SG` (Singapore), `HK` (Hong Kong SAR), `TH` (Thailand), `ID` (Indonesia), `KH` (Cambodia), `MV` (Maldives), `UZ` (Uzbekistan), `BY` (Belarus), `ET` (Ethiopia), `DJ` (Djibouti).
- **Sectors:** `CAT_AVIATION`, `CAT_RAIL`, `CAT_CONVENTION`, `CAT_STADIUM`, `CAT_INDUSTRIAL`, `CAT_BIPV`, `CAT_SOIL`, `CAT_NOISE`, `CAT_MICROGRID`.

## Rules for Updating Projects (`data/projects.json` & `data/meta.json`)
1. **Tracks & Deadlines:**
   - `OPEN_TENDER`: Live public tenders whose `closing_date` (`YYYY-MM-DD`) is strictly after today.
   - `MEGA_PROJECT`: Major unawarded or active-subcontracting programs (`2026–2030`); set `closing_date` only for explicit PQQ/RFP/EOI deadlines, otherwise `null`.
2. **Project-Specific Deep URLs Only:** Every `url` must point directly to the specific project page, official tender detail page, MDB project page, or dedicated project article — never root homepages (`/`, `/en/`), never search grounding redirects, and never 404/broken links.
3. **Full Trilingual Fields:** Every item must provide natural `ar`, `zh`, and `en` strings for `title`, `summary`, `authority`, `value`, `timeline`, and `contact`.
4. **Public Repo Hygiene:** Keep all summaries neutral and engineering-focused; never include internal company notes, employee-only remarks, or local file paths.
5. **Cache-Busting on Deploy:** Whenever `data/projects.json` or frontend files change, bump the `?v=...` query parameter on `data/meta.json` & `data/projects.json` in `js/app.js` and on CSS/JS links in `index.html`, then commit and push to `origin main`.
