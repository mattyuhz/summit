# Codex Build Guidance

## Purpose

Build a personal trails, trips, and gear journal from the requirements in `PROJECT_PLAN.md`.

`PROJECT_PLAN.md` is the product source of truth. If an implementation choice conflicts with it, preserve the user-facing behavior described there and ask before expanding scope.

## Working style

- Build in small, reviewable phases.
- Complete and verify the current phase before starting the next.
- Prefer clear language in the interface.
- Keep setup simple for a nontechnical owner.
- Do not add a paid service without explicit approval.
- Record meaningful new product decisions in `PROJECT_PLAN.md`.

## First-version technology

- Use Nuxt, Vue, and TypeScript.
- Keep the site compatible with static publishing on GitHub Pages.
- Store information in the browser for the first version (IndexedDB, so it holds plenty and survives refreshes).
- Make the site installable to a phone's home screen; on iPhone this also protects saved data from being cleared after long gaps between visits.
- Keep storage behind a small data-access layer so cloud storage can replace it later.
- Do not add Drizzle, a remote database, authentication, or Vercel during the first version.
- Provide JSON backup/restore and user-friendly XLSX/CSV import plus CSV export.
- Prefer XLSX for the initial spreadsheet migration when linked cell text must retain its underlying URL.

## Scope boundaries

- Do not build an unofficial AllTrails connector or scrape signed-in pages.
- Never request or store AllTrails credentials.
- Treat spreadsheets and route files as user-controlled imports.
- Do not add accounts, collaboration, public profiles, navigation, weather, permit booking, or AI features unless the plan is explicitly updated.

## Data rules

- Keep trails separate from trips.
- Keep future-trail priority separate from completed-trip rating/rank.
- A trip must preserve a snapshot of its gear so later gear edits do not rewrite history.
- Calculate gear mileage from completed trips; do not require duplicate manual entry.
- Keep original source values and import metadata where practical.
- Preview imports before saving them.
- Flag uncertain values instead of guessing.
- Never silently discard, overwrite, or merge imported records.

## Experience requirements

- Design for phone and desktop from the beginning.
- Make the primary actions obvious: find a trail, plan a trip, record a trip, and review gear.
- Keep forms short and allow optional fields to remain blank.
- Use accessible labels, keyboard navigation, readable contrast, and clear error messages.
- Make backup status and local-only storage understandable without technical jargon.

## Verification

Before declaring a phase complete, verify:

- spreadsheet import preview and error handling;
- preservation of notes, links, and blank values;
- add/edit/search/filter behavior;
- trail-to-trip relationships;
- gear-list copying and historical gear snapshots;
- gear-mile calculations;
- saving after a browser refresh;
- backup download and restore;
- phone and desktop layouts;
- a production build and GitHub Pages publishing path.

Use representative sample data first. Do not modify the user's original spreadsheet during development.
