# Summit — Plan Assessment

**Date:** 2026-08-05
**Reviewed:** `PROJECT_PLAN.md`, `AGENTS.md`, `README.md` (committed unchanged alongside this file)

## Verdict

This is an unusually disciplined plan, and it is buildable exactly as scoped. The domain model is right, the technology is sized to the problem, and the explicit "postponed" list is the strongest part of the document — it is what will keep the first version finishable. Recommendation: proceed to Phase 1 after resolving the items below. None of them change the product; they are durability, deployment, and sequencing details that are much cheaper to decide now than mid-build.

## What the plan gets right

- **Trail vs. trip separation**, with multiple trips per trail, and **priority vs. rating kept apart**. This is the modeling decision most spreadsheet-replacement apps get wrong, and it is what makes "keep history" achievable.
- **Gear snapshots on trips** so later gear edits never rewrite a trip's record, and **gear mileage derived from completed trips** instead of typed twice.
- **Import posture**: preview before save, flag instead of guess, preserve original values, never silently drop or merge. This is the right trust model for messy spreadsheet data.
- **Local-first with a data-access layer**, so cloud storage can slot in later without a rewrite.
- **XLSX preferred for link preservation** — correct; CSV exports of Google Sheets keep only display text for linked cells.

## Recommendations before Phase 1

### 1. A model gap: trails have no status field, but the plan filters by one

Section 5.A filters trails by status and the import maps the sheet's Status column, but the Trail entity in section 7 has no status field — status belongs to trips, which don't exist until Phase 2. Recommended resolution:

- **Phase 1:** keep the imported status text on the trail as part of its preserved original values, and derive a simple displayed status from it (e.g., Idea / Planned / Completed) for filtering.
- **Phase 2:** offer a previewed, confirmable migration that converts "Completed …" statuses into real trip records, using the preserved original text (dates like `Completed 07/24-25/26` stay flagged for confirmation, as the plan already specifies).

This keeps a single source of truth once trips exist: a trail's status becomes derived from its trips rather than stored alongside them where the two could disagree.

### 2. Browser storage: use IndexedDB, and plan for iPhone eviction

"Store in the browser" should mean **IndexedDB** (via a small library like Dexie), not localStorage. localStorage is ~5 MB, synchronous, and the first thing cleared; a trail library with import metadata and gear history will outgrow it.

The bigger risk is on the phone: **iOS Safari deletes a site's storage after about 7 days of not visiting it** — unless the app is installed to the home screen. Given the "useful on the trail" principle, recommend, all inside Phase 1:

- IndexedDB behind the planned data-access layer;
- request persistent storage (`navigator.storage.persist()`);
- a minimal **installable web app** (manifest + basic offline shell) so "Add to Home Screen" works — this is what protects iPhone data and makes the app open offline at a trailhead. It is a small addition, not scope creep, and it directly serves principle 6.
- plain-language status on the Import & Backup screen, e.g. *"Saved on this device only · Last backup 12 days ago."*

### 3. GitHub Pages deployment specifics

Classic first-deploy failure modes, worth baking into the Phase 1 checklist:

- Project pages serve from `/summit/`, so Nuxt needs `app.baseURL` set and a static build (`nuxi generate`).
- Add a `.nojekyll` file and a `404.html` fallback so refreshing a deep link like `/summit/trails/abc` works on the published site.
- Deploy with the official GitHub Pages action; **"deep-link refresh works on the published site"** should be an acceptance check.

### 4. Test the real XLSX export early

Google Sheets stores links three ways: cell hyperlinks, `HYPERLINK()` formulas, and rich-text runs. The importer should handle all three (free libraries — exceljs or SheetJS — read hyperlink targets). Build the parser against a fixture spreadsheet that replicates the real quirks first: `CALIFORNIA` section headings, `37mi`, `3-4` day ranges, `Completed 07/24-25/26`, blank cells, multi-line notes, linked cells. Then run the real export through it before trusting the import.

### 5. Version the backup format

Make the backup a single JSON document with a `formatVersion` and export date, validate it on restore, show counts before applying, and make **restore an explicit full replace with confirmation**. Merging belongs to the spreadsheet-import flow, not to restore. A version number means future schema changes can migrate old backups instead of rejecting them.

### 6. Small engineering defaults

- IDs via `crypto.randomUUID()`; `createdAt`/`updatedAt` on every record.
- Unit tests for the two pure-logic hotspots — import parsing/normalization and gear-mileage calculation — plus one test of the backup → restore round trip.
- Gear mileage rule (Phase 3, decide now): use the trip's actual miles; if blank, fall back to the trail's estimated miles and mark the figure approximate.

## The AllTrails connector

Checked during this session:

- The workspace has the **official AllTrails connector** installed in claude.ai ("Find your next hike"), and it was enabled and verified live during this session. It offers five tools: search trails by name, find trails near a location, find trails within map bounds, get trail details (stats, features, difficulty, review summary, AllTrails link), and get a trail weather overview.
- It is **authless**: it searches public trail information. It cannot read a personal AllTrails account, saved lists, or completed hikes — so personal-history syncing remains impossible, and the plan's caution there stays correct.
- A pleasant side effect: the weather-overview tool means trailhead weather can be checked during Claude research sessions without the app implementing weather (which §10 rightly postpones).

**How it fits without breaking the plan's boundaries:** the connector runs at the Claude layer, not in the app. The published app is a static site — it cannot call connectors, holds no credentials, and scrapes nothing, exactly as `AGENTS.md` requires. The workable pattern:

1. During Claude working sessions, use the connector to research trails — estimated miles, trailhead, route facts, the AllTrails link itself.
2. Claude emits the results in the app's import format (CSV/JSON).
3. The rows pass through the app's normal preview-and-confirm import, labeled with source and import date — exactly what section 9 "Later" prescribes for imported facts.

This keeps user-controlled imports as the dependable path while making trail research much faster. The Google Drive connector (also installed) can similarly let Claude read the exported copy of the source sheet during the Phase 1 import work.

### Proposed amendment to PROJECT_PLAN.md §9 (pending approval)

> **Claude AllTrails connector.** An official AllTrails connector exists in claude.ai and is installed for this workspace. It is authless: it reads public trail information only and cannot access a personal AllTrails account. The published app does not use it — the app remains static, credential-free, and connector-free. During Claude working sessions, the connector may be used to research trails and produce rows for the app's normal import preview, labeled with source and import date.

## Findings from the real spreadsheet export

Analyzed 2026-08-06 from an XLSX export of the live sheet (analyzed locally, original untouched; the export itself is deliberately **not** committed to this public repository). Four findings change the import work:

1. **There are two data sheets, and they mostly don't overlap.** `California Trail and Backpackin` is the current tracker matching §8 exactly (22 trails, all California, header on row 2 under a `CALIFORNIA` banner, one blank spacer row to skip). `Sheet4` is an older multi-state list — 31 trails under `CALIFORNIA`, `COLORADO`, `IDAHO`, `OREGON`, `WASHINGTON`, `WYOMING` section headings (merged cells), with a slightly different column set (`Date` instead of `Status`/`Trailhead`/`Drive Time`, and its `Date` column is entirely empty). Only 6 trails appear in both; 25 (all the out-of-state ideas) exist **only** in `Sheet4`. The importer must read both sheets and de-duplicate the overlap on day one — §8's "later imports" duplicate matching is actually a first-import requirement.
2. **AllTrails links live on the trail-name cells.** 17 of the 22 current-tracker trail names are hyperlinks to alltrails.com. The "AllTrails or other source link" field maps from the *name cell's underlying hyperlink*, not from a dedicated column. Permit/planning links are likewise display-text-over-URL (recreation.gov, nps.gov, wta.org, fs.usda.gov, …) — 79 hyperlinked cells total, none recoverable from a CSV export, which settles the XLSX-first decision with hard data.
3. **The quirk inventory is confirmed, with exact examples for parser fixtures.** Miles: numbers stored as text plus twelve `37mi`-style suffixed values. Days: `5-6`, `1 or 2`, `2-3 weeks`, `1 ` (trailing space). Status: exactly one non-blank value in the whole sheet — `Completed` + embedded newline + `07/24-25/26`, the plan's own flag-don't-guess example, so multiline cell values are real. Drive times are inconsistent free text (`3hr 42min`, `4hr 51m`) — keep as text as planned. Permit types include long self-issue descriptions — keep free text, don't force an enum.
4. **A third sheet holds four feature requests** not reflected in the plan: an automatic trailhead finder via AllTrails; drive time from home (Oakland); combining nearby trails into a single trip; and Google Calendar sync to suggest dates. The first two are served at research time by the now-verified AllTrails connector (trail details include coordinates-based lookup) without touching the app. Calendar sync is likewise a Claude-session capability (a Google Calendar connector is installed) rather than an app feature. The third — **multi-trail trips** — is a genuine data-model question: §4 defines a trip as one trail. Recommendation: keep one-trail trips for Phases 1–3 but store the trip→trail link in a shape that can widen later, and record the feature in §10's postponed list so it isn't forgotten.

## Suggested Phase 1 build order

Six small, reviewable chunks, per `AGENTS.md`:

1. Scaffold: Nuxt static build, GitHub Pages workflow, base URL, installable-app manifest.
2. Data layer: schemas, IndexedDB repositories, backup download/restore.
3. Trail library: add/view/edit, search, filter, sort.
4. Import: fixture-first XLSX/CSV parsing, preview and correction, flagged rows, import log.
5. Polish: phone layout, accessibility pass, backup-status messaging.
6. Verification against the §12 checklist, including the real spreadsheet export and the published-site deep-link check.

## Suggested defaults for the §14 open decisions

To be decided at screen-design time as planned; defaults I'd pick, so no decision blocks the build:

| Decision | Suggested default |
|---|---|
| App name | **Summit** (matches the repo) |
| Rating scale | 5 stars |
| Personal rank | Favorite marker + optional exact rank number |
| Priority labels | Now / Soon / Someday |
| Gear feedback choices | The six listed in §5.C, as toggle chips, plus free-form note |
| Home screen emphasis | Upcoming trips first, then high-priority ideas |
