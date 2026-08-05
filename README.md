# Trails & Backpacking App

> A personal trail, trip, and gear journal that turns a hiking spreadsheet into something easier to search, plan with, and learn from.

## The idea

This app will become the personal home for:

- trails you are researching;
- trips you are planning;
- trips you have completed and want to remember;
- ratings, rankings, and notes;
- gear lists and lessons from using each item.

AllTrails can remain the place for trail discovery and navigation. This app will focus on your own planning, decisions, history, and gear experience.

## The simple first version

The first version will:

1. Import a copy of the existing Google Sheet.
2. Show the trails in a cleaner, searchable library.
3. Let you plan and record trips.
4. Save ratings, rankings, and notes.
5. Attach gear to a trip and record what worked or did not.
6. Save everything in your browser.
7. Let you download and restore a backup.
8. Publish free through GitHub Pages.

It will **not** require an account, database, paid service, or AllTrails login.

## Planning documents

- [PROJECT_PLAN.md](PROJECT_PLAN.md) is the main product plan and first-version checklist.
- [AGENTS.md](AGENTS.md) gives Codex clear instructions for building the project later.

## Recommended next steps

1. Review the plan and adjust anything that does not feel right.
2. Export the current Google Sheet as both `.xlsx` and `.csv` files.
3. Keep the original sheet untouched as the source copy.
4. Create a new GitHub repository for the app.
5. Ask Codex to build Phase 1 from `PROJECT_PLAN.md`.
6. Try the app with a small copy of the data before importing everything.

## Current decision

Start small with **Nuxt, Vue, and TypeScript**, saved locally in the browser and published on **GitHub Pages**. Add a database and accounts only if access across multiple devices becomes important.
