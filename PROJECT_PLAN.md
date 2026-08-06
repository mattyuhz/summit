# Trails & Backpacking App — Project Plan

## 1. Product summary

Create a personal app for researching trails, planning backpacking trips, recording completed trips, and learning from the gear used on each trip.

The app should replace the growing spreadsheet without trying to replace AllTrails. AllTrails remains useful for discovery and navigation; this app becomes the place for personal organization, comparison, decisions, history, and gear notes.

## 2. What success looks like

The app is successful when it is easier than the spreadsheet to:

- find a trail;
- choose what to do next;
- keep permit and planning links together;
- record a completed trip in a few minutes;
- rate and compare trips;
- reuse a packing list;
- remember which gear worked and which did not;
- see how many trip miles are associated with a gear item;
- keep a portable backup of all information.

## 3. Product principles

1. **Personal first.** Build for one person before adding accounts or social features.
2. **Easy to trust.** Never overwrite imported information without a preview and confirmation.
3. **Keep history.** A completed trip and its gear should not change when a trail or gear template is edited later.
4. **Own the data.** Everything should be exportable and restorable.
5. **Add complexity only when useful.** Do not add a database, paid service, or unofficial integration just because it is available.
6. **Useful on the trail.** The layout should work well on both a phone and a computer.

## 4. An important distinction

A **trail** and a **trip** are different:

- A **trail** is the route itself: location, estimated distance, permit details, trailhead, and research links.
- A **trip** is a particular time you planned or hiked that trail: dates, actual distance, rating, notes, and gear used.

This lets the same trail have multiple trips without overwriting earlier memories or gear lessons.

Two types of ranking should also stay separate:

- **Priority** answers: “How much do I want to do this future trail?”
- **Rating/rank** answers: “How much did I enjoy this completed trip compared with others?”

## 5. First version

### A. Trail library

- Import the existing spreadsheet.
- Add, view, and edit a trail.
- Search by trail name or location.
- Filter by status, location, distance, number of days, and permit type.
- Sort by priority, rating, distance, or name.
- Preserve useful links, including AllTrails, permits, and planning pages.

### B. Trip journal

- Plan a trip from an existing trail.
- Record planned and actual dates.
- Record actual miles and days.
- Mark a trip planned, completed, cancelled, or skipped.
- Add a rating, optional personal rank, favorite marker, and notes.
- Show previous trips on the same trail.

### C. Gear and packing lists

- Create a small library of gear owned.
- Create a reusable packing list.
- Apply that list to a trip.
- Adjust the trip copy without changing the reusable list.
- Record whether each item was packed, worn, or consumable.
- Record trip-specific feedback such as:
  - worked well;
  - too heavy;
  - not warm enough;
  - not needed;
  - did not use;
  - replace before the next trip.
- Add a free-form note to any item.
- Calculate gear mileage from completed trips rather than asking for it manually.

### D. Import and backup

- Import an XLSX or CSV copy exported from the current Google Sheet.
- Preview and correct the import before saving it.
- Explain which rows were added, skipped, or flagged.
- Download a complete backup.
- Restore a backup later.
- Export trail and trip data in a familiar format.

## 6. Main screens

### Home

Shows upcoming trips, high-priority trail ideas, recently completed trips, and recent gear lessons.

### Trails

A searchable and filterable version of the current spreadsheet.

### Trail details

Shows route facts, permit information, trailhead, links, research notes, priority, and trips associated with the trail.

### Trip details

Shows dates, actual mileage, rating, rank, journal notes, the gear taken, and gear feedback.

### Gear

Shows gear items, weight, total trip miles, general notes, and recent lessons.

### Import & backup

Provides spreadsheet import, preview, backup download, and restore.

## 7. Information the app keeps

### Trail

- Name
- State or region
- Location or park/forest
- Estimated miles
- Estimated minimum and maximum days
- Permit type
- Permit link
- Planning link
- AllTrails or other source link
- Trailhead
- Drive time
- Research notes
- Future-trip priority
- Tags or season notes

### Trip

- Linked trail
- Status
- Planned dates
- Actual dates
- Actual miles and days
- Rating
- Optional personal rank
- Favorite marker
- Trip journal or notes

### Gear item

- Item name
- Category
- Brand or model
- Weight and unit
- General notes
- Active, replaced, or retired status

### Packing-list item

- Linked packing list
- Linked gear item
- Quantity
- Packed, worn, or consumable type

### Trip gear result

- Linked trip
- A snapshot of the gear item used at that time
- Quantity
- Taken or left home
- Used or unused
- Feedback labels
- Trip-specific note

## 8. Spreadsheet import plan

### What the real export showed (checked 2026-08-06)

The workbook actually holds two lists, not one. The current tracker sheet matches the columns below (California trails). An older sheet also exists with trails across California, Colorado, Idaho, Oregon, Washington, and Wyoming — most of those appear nowhere else, so **both sheets are imported** and the handful of trails that appear in both are matched up rather than duplicated. AllTrails links are stored as clickable trail names, so the link is read from the name cell itself.

### Columns visible in the current sheet

| Current column | Destination in the app |
|---|---|
| Status | Trail/trip status; completed values may create a completed trip |
| Trail | Trail name |
| Location | Location or park/forest |
| Miles (est) | Estimated miles |
| Days (est) | Estimated minimum/maximum days |
| Permit Type | Permit type |
| Permit Link | Permit link |
| Planning Link | Planning link |
| Notes | Research notes |
| Trailhead | Trailhead |
| Drive Time | Drive time |

Section headings such as `CALIFORNIA` should be carried into the state/region field for the rows beneath them.

### Import process

1. Export a copy of the Google Sheet as XLSX and CSV; leave the original untouched.
   - Prefer XLSX when the sheet contains linked text because it is more likely to preserve the underlying web addresses.
   - Treat CSV as a useful fallback when links already appear in their own URL columns.
2. Load the rows into an import preview.
3. Show how each column will map into the app.
4. Normalize clear values, such as `37mi` to 37 miles.
5. Flag uncertain values instead of guessing.
6. Let the user correct rows before importing.
7. Show a final count of added, skipped, duplicate, and flagged rows.
8. Keep the original row text and source information so an import can be traced or undone.

Examples such as `Completed 07/24-25/26` should be flagged for confirmation because the intended date is not certain.

### Later imports

Future imports should match likely duplicates and offer to update them rather than silently creating another copy.

## 9. AllTrails approach

### First version

- Save an AllTrails link on a trail.
- Let the user enter or edit trail details.
- Allow user-controlled spreadsheet imports.
- Do not request or store AllTrails credentials.
- Do not depend on scraping or an unofficial connection.

### Later

- Accept route files that the user downloads, such as GPX, CSV, or JSON.
- Use GPX for a route line, elevation details, and a map if that becomes useful.
- Label imported facts with their source and import date.
- Reconsider direct syncing only if a supported integration becomes available.

A ChatGPT connection to Google Drive may help work with the source spreadsheet, but it does not automatically give the finished app access to AllTrails or create a live data pipeline.

### Claude AllTrails connection (added 2026-08-06)

Claude has an official AllTrails connection available during working sessions. It looks up public trail information only — it cannot see a personal AllTrails account, saved lists, or completed hikes. The app itself never uses it: the app stays a simple website with no logins and no outside connections. Instead, Claude can use it while helping with research — looking up a trail's distance, trailhead, or conditions — and turn the results into rows for the app's normal import preview, labeled with where they came from and when. The same applies to Claude's Google Calendar connection for suggesting trip dates.

## 10. What is intentionally postponed

- Accounts and passwords
- Syncing between devices
- Automatic AllTrails syncing
- Scraping signed-in AllTrails pages
- Public profiles or social features
- Collaborative trip planning
- Turn-by-turn navigation
- Permit booking or live permit availability
- Automatic weather and drive times
- Advanced map analysis
- AI-generated trail summaries
- Complex recommendation formulas
- Paid services

## 11. Roadmap

The initial release contains Phases 1–3, but each phase should be built and reviewed separately so the project never becomes overwhelming.

### Phase 1 — Replace the spreadsheet

Import trails, browse and filter them, edit trail details, save data in the browser, and export/restore a backup.

### Phase 2 — Add the trip journal

Plan trips, record completed trips, and add dates, actual mileage, ratings, ranks, favorites, and notes.

**Decision (2026-08-06):** Phase 2 centers on a **planning mode** with live totals, inspired by how Mahonia handles pack weight. A trip is laid out day by day — Day 1, Day 2 — by adding trails from the library, while big running numbers at the top show total miles, elevation gain, estimated time, and days. Time is estimated from distance and climb when not set by hand. A day can hold more than one trail, which delivers the "combine nearby trails into one trip" wish early. Trails gained two optional fields to feed this: elevation gain and hiking time.

### Phase 3 — Learn from gear

Add the gear library, reusable packing lists, trip-specific loadouts, item feedback, and calculated gear mileage.

**Decision (2026-08-06):** packing lists and pack-weight math are handled by pairing with [Mahonia](https://mahonia.app), a free, open-source gear-list and pack-weight tracker — a trip in Summit stores a link to its Mahonia packing list rather than rebuilding those features. Summit's own gear work narrows to what nothing else offers: per-trip gear feedback ("too heavy", "not warm enough") and gear mileage calculated from completed trips.

### Phase 4 — Use it anywhere

Only if useful, add an account, private cloud storage, multi-device syncing, and optional sharing. This is the point where a database and a host such as Vercel may become appropriate.

### Phase 5 — Add supported integrations

Consider route-file imports, maps, weather, permit reminders, and other services one at a time.

## 12. First-version completion checklist

- [ ] An XLSX or CSV copy of the existing Google Sheet can be selected for import.
- [ ] The import can be previewed and corrected before it is saved.
- [ ] Notes, links, section headings, and blank cells are preserved appropriately.
- [ ] Uncertain dates or values are flagged rather than guessed.
- [ ] Trails can be added, viewed, edited, searched, sorted, and filtered.
- [ ] A trail can have planned and completed trips without losing its general research information.
- [ ] A trip can store dates, actual mileage, a rating, a rank, a favorite marker, and notes.
- [ ] A reusable gear list can be copied onto a trip.
- [ ] Gear on a completed trip keeps its historical details even if the original item changes later.
- [ ] Each trip gear item can receive feedback and a note.
- [ ] Gear mileage is calculated from completed trips.
- [ ] Information remains after the page is refreshed.
- [ ] A complete backup can be downloaded and restored.
- [ ] The app works comfortably on a phone and a computer.
- [ ] The app publishes successfully through GitHub Pages.
- [ ] The first version requires no account, paid service, database, or AllTrails login.

## 13. Risks and safeguards

### Browser-only storage can be cleared

Show a regular backup reminder and make backups easy. Cross-device syncing can be added later if this becomes frustrating.

### Spreadsheet values are inconsistent

Use a preview and correction step. Preserve original values and never silently discard a row.

### The first version could grow too large

Build and review one phase at a time. New ideas go into the later list until the current phase works.

### Third-party integrations may change

Treat user-controlled imports as the dependable path. Do not make the core app depend on an unsupported service.

## 14. Decisions to confirm during the build

Current choices (agreed 2026-08-06; any of these can change later):

- The app name: **Summit**
- Ratings: **five stars**
- Personal rank: **a favorite marker plus an optional rank number**
- Future-trail priority labels: **Now / Soon / Someday**
- Gear feedback choices: **the six listed in section 5.C**, shown as tap-to-toggle labels, plus a free-form note
- Home screen: **upcoming trips first, then high-priority trail ideas**
