# MEMORY.md — Routinely

Running log of decisions and progress. Read this at the start of every session.

---

## Progress

- **Step 1 — Project scaffold: ✅ done (2026-06-14).** Tested in browser by the user — screen loads.
- **Supabase connected: ✅ done (2026-06-14).** Project created at supabase.com, keys added to `.env`,
  connection verified (a test query authenticated correctly). Uses the new `sb_publishable_…` key format.
- **Step 2 — Database tables: ✅ done (2026-06-14).** All 7 tables created via `supabase/schema.sql`
  in the Supabase SQL Editor; verified all 7 are reachable by the app. RLS enabled with permissive
  "allow all" policies (single-user, no-login app — see decision below).
- **Step 3 — Daily recurring tasks: ✅ done (2026-06-14), tested by user.** Component at
  `src/components/DailyRecurring.jsx`, rendered by `src/App.jsx` under a "Today" header. Supports
  add / tick (cross out + fade + drop to bottom) / remove (soft-delete via `active=false`).
  Daily reset is implicit: completion is stored per-date in `recurring_task_log`, so a new day
  shows everything unticked automatically.
- **Step 4 — Priorities: ✅ done (2026-06-14), tested by user.** Component at
  `src/components/Priorities.jsx`. Per-day items (max 4), tick to complete (cross out + fade,
  stays in place — no drop-to-bottom), remove via hard delete. Add box hides once 4 exist.
  Blue accent checkbox (design system only specced Daily's).
  Layout: Priorities + Daily now sit **side by side** (2-col grid in `src/App.jsx`, `items-start`).
  Add-row overflow fixed with `min-w-0` on inputs + `shrink-0` on buttons (in both components).
- **Step 5 — Task list: built (2026-06-14), awaiting user test.** Component at
  `src/components/TaskList.jsx`, full-width below the Priorities/Daily row in `src/App.jsx`.
  Per-day general to-dos (no cap), tick to complete (cross out + fade + drop to bottom),
  remove via hard delete, ordered by `created_at`. Colour: soft lavender (box `#EDE6F3`,
  accent/text `#6E5A87` / `#463459`) — a new pastel, since green is reserved for Plan.
- **Step 6 — Plan: ✅ done (2026-06-14), tested by user.** Component at `src/components/Plan.jsx`,
  full-width below Tasks in `src/App.jsx`. Timed items (`time_blocks`: time + title, per-day),
  sorted by time, 12-hour format with zero-padded hour ("09:30 am") so times line up.
  Supports **add, edit, and delete** per event (edit = pencil icon → inline time+title fields with
  Save/Cancel; updates time & title only, not date). No tick/complete (no such field in model).
  **Future scheduling:** add form has a slim **date "chip"** (soft pill showing "Today"/date; taps
  open native calendar via a hidden `<input type=date>` + `showPicker()`), `min`=today. Today's
  events show as cards; future events show under an **"Upcoming"** subsection grouped by date
  (one query `gte('date', today)`, split in JS).
  **Layout:** each event is its own **green card** (`#E4EEDC`, the section colour) — so the section
  has NO filled panel (cards float on the off-white bg). "Plan" label is inset (`px-5` on section)
  to align with other section titles; card lists use `-mx-5` to span full width, lining up edge-to-
  edge with the Tasks box. *(Deliberate divergences from CLAUDE.md's design: future scheduling, and
  Plan as cards rather than a solid panel — both at user's request. Revisit in Step 10 layout pass.)*
  - **Day-pills redesign (2026-06-21) — now matches CLAUDE.md feature 4.** Replaced the date "chip"
    and the "Upcoming" grouped view with a **row of day pills** at the top of the Plan card: Today +
    next 6 days (short weekday labels) + a calendar control to pick a further date (hidden
    `<input type=date>` + `showPicker()`, which appends a pill for that far date). Active pill
    `#4E7340` filled / white text; others `#EDF2E6` / green text. A `selectedDate` state drives the
    view: the card shows **that day's events** (filtered from the same `gte('date', today)` load) and
    the add row saves to `selectedDate`. Event boxes unchanged (pale green `#E4EEDC`) except the
    **time is now bold `#3C5630`** on the left, title beside it. Edit/delete per event kept.
    No DB change (uses existing `time_blocks.date`). Inside the white Card with the green PLAN label.
- **2026-06-14 — Two layout styles now in play (revisit in Step 10).** Priorities/Daily/Tasks are
  solid coloured panels; Plan/Notes/Reflection are "panel-less" (section-coloured boxes on the
  off-white bg, title inset, content full-width via `-mx-5`). User chose the panel-less style for
  Plan, then asked for Notes + Reflection to match.
- **2026-06-14 — Section titles made BOLD (`font-bold`), at user's request.** This contradicts
  CLAUDE.md's design rule ("two font weights only: regular and medium, nothing bold"). User
  confirmed they want bold anyway. (The "Upcoming" sub-label in Plan stays medium.)
- **2026-06-14 — Layout style resolved (Step 10): "boxes with titles outside."** User likes the
  solid coloured boxes but wanted every section title to sit ABOVE its box (not inside). Applied to
  all six. Resolves the earlier panel vs panel-less split.
- **2026-06-14 — Daily tasks grouped by editable categories.** User chose custom (add/rename/delete)
  categories that are always shown. Default four: Film, Edit, Post, Scroll. This extends the original
  data model (CLAUDE.md had `recurring_tasks` flat); see [[step-progress]] entry above.
- **Step 7 — Notes: ✅ done (2026-06-14).** Component at `src/components/Notes.jsx`, full-width below
  Plan. One free-text note per day (`notes` table, unique per date, upsert on `date`). Auto-saves
  700ms after typing stops + on blur; small "Saving…/Saved" hint. **Styled like Plan** (per user):
  no solid panel — title inset (`px-5`), the note is a full-width yellow box (`#F6EED9`, `-mx-5`)
  that **auto-grows from one line** (textarea height = scrollHeight on change).
- **Step 8 — Reflection: ✅ done (2026-06-14), tested by user.** Component at
  `src/components/Reflection.jsx`, full-width below Notes. `reflections` table, one row per day
  (upsert on `date`); score + notes always saved together. 5 tappable circles (all 36px, centered;
  filled `#D07B3C`, empty `#E0B591` outline); tap N fills 1→N; tapping current rating clears it
  (score 0 → stored as `null`). Auto-growing + auto-saving thoughts box (white-ish on orange).
  **Layout:** "Reflection" label is a Plan-style section heading (inset, no panel); below it an
  **orange box** (`#F7E6D5`, `-mx-5`) holds a centered prompt **"How productive was today?"**, the
  circles, then the thoughts box.
- **ALL SIX FEATURE SECTIONS COMPLETE** (Daily, Priorities, Tasks, Plan, Notes, Reflection).
- **Step 9 — Carryover: ✅ done (2026-06-14), tested by user.** Component at
  `src/components/Carryover.jsx`, rendered between header and sections in `src/App.jsx`. Soft-red
  strip (`#F7E2E0` / `#9E3B33` / `#7A2C25`) showing incomplete `priorities` + `tasks` from
  **yesterday's date** (computed live, no table). Returns `null` when nothing to carry over.
  Has a small left arrow icon (corner-down-right SVG). **Label is "INCOMPLETE"** (user renamed from
  "Carryover"). Titles joined with " · ".
  *(Limitation by design: only looks at literal yesterday, not the most recent used day. Tested by
  seeding 2 incomplete items dated 2026-06-13, then deleting them.)*
- **Step 10 — Full layout pass: ✅ done (2026-06-14), tested by user.** Unified all six sections to
  one pattern (user's choice): **bold title OUTSIDE/above** each coloured box, content in the box,
  all left-aligned with the header. Priorities/Daily/Tasks had titles lifted out of their boxes;
  Plan/Notes/Reflection normalised off the old `px-5`/`-mx-5` trick to the same flush layout.
- **Daily categories added (2026-06-14, part of Step 10), tested by user.** Daily recurring tasks
  are now grouped under editable **category subheadings**. New table `recurring_categories`
  (id, name, sort_order) + `recurring_tasks.category_id` FK (`on delete cascade`). Seeded with
  **Film, Edit, Post, Scroll**. UI in `src/components/DailyRecurring.jsx`: per-category "+ Add task"
  (Enter to add), tick/remove within group (done drops to bottom of its group), rename category
  (pencil), delete category (× with `window.confirm`, removes its tasks), "+ New category" at bottom.
  Tasks with no category render under an "Other" heading. **Schema appended to `supabase/schema.sql`.**
- **Step 11 — PWA: ✅ setup done (2026-06-16), tested on Mac (Chrome install + offline work).**
  Uses `vite-plugin-pwa` (configured in `vite.config.js`): manifest (name/colours/icons,
  `display: standalone`), auto-update service worker for offline, `devOptions.enabled` so it's
  active in dev too. iOS meta tags in `index.html`. **NOT yet installed on iPhone — needs HTTPS
  deployment first (Vercel/Netlify).**
  - **Real app icon ✅ done (2026-06-22).** The "all-four-ticked" splash motif (4 coloured
    checkboxes + bars on `#FCFBF9`), generated from code via `/tmp/gen_app_icon.py` (pure-Python
    PNG, draws circles/rounded-bars/white ticks) at **1024×1024 master**, then `sips`-resized to
    512/192/180. Files in `public/`: `pwa-1024x1024.png`, `pwa-512x512.png`, `pwa-192x192.png`,
    `apple-touch-icon.png` (180). Manifest icons updated (incl. 1024 + 512 maskable). Replaces the
    old blue placeholder.
- **Animated splash screen: built + previewed (2026-06-16), user happy with look.** Component
  `src/components/Splash.jsx` + `Splash.css` (pure CSS animations). Motif = vertical list of 4
  items (circular checkbox + rounded bar), colours blue `#7CA0CE`, pink `#D88AAC`, green `#8FB573`,
  yellow `#E0C36B`, bars 10px tall widths 62/48/56/40, on `#FCFBF9`. Items tick top→bottom 0.6s
  apart (checkbox fills + white tick, bar brightens), hold, then whole splash fades (~3.4s total).
  Honours `prefers-reduced-motion`. List `gap: 10px`.
  **Previewed in isolation** at `/splash.html` (entry `src/splash-preview.jsx`, with Replay button).
  - **✅ Wired into app startup (2026-06-23), tested by user.** `App.jsx` renders `<Splash
    onDone={…}>` as an overlay on launch, gated by `sessionStorage` key `routinely-splash-shown` so it
    plays **once per session/launch** (not every refresh). Fades to reveal the app behind it.
  - **Greeting restyled (2026-06-23):** time-of-day greeting is now **serif italic, 34px, weight 700**
    (`'Iowan Old Style'/Palatino/Georgia/serif`), **fades in first** (0.5s), then the 4 items tick in
    one-by-one (delays `0.5 + i*0.6s`) and settle; splash fade-out at 3.3s, total ~3.9s (`TOTAL_MS`).
    Splash **background changed to `#F4F2EE`** to match the app (seamless fade). Icon TODO resolved
    separately (real icon done — see PWA entry).
- **Step 12 — Polish: in progress (2026-06-16).** User picked 2 items.
  - **Calmer loading: ✅ done + tested.** Replaced each section's "Loading…" text with a soft pulsing
    placeholder. New `src/components/Loading.jsx` + `Loading.css` (`<Loading color={ACCENT} />`), used
    in all 6 sections. Honours `prefers-reduced-motion`.
  - **Save-failed warning: ✅ done (2026-06-22), tested by user — red banner appears offline.**
    New `src/lib/notify.js` (`notifyError()`
    dispatches a window event) + `src/components/SaveError.jsx` (gentle soft-red banner, bottom,
    auto-hides 4s), mounted once in `App.jsx`. `notifyError()` called in the save-failure catches of
    Daily/Priorities/Tasks/Plan (tap/add/remove/edit + category ops). Notes & Reflection keep their
    existing inline "Could not save" status. Test by going offline (DevTools) and ticking/adding.
  - Not chosen by user (skipped for now): tidy duplicated `todayStr()`, browser-tab favicon.
- **Coach (AI assistant via Google Gemini): ✅ done (2026-06-21), tested by user — working.**
  (User added their `GEMINI_API_KEY` to `.env`; replies coming through.)
  **Tuned (2026-06-21):** replies are short, direct **bullet points** (prompt in `server/coach.js`);
  each day's reply is **persisted in `localStorage`** (`routinely-coach-<date>`) so it survives
  refresh/reopen (card auto-opens to show it), older days cleared. **Gotcha fixed:** 2.5-flash's
  internal "thinking" tokens ate a low `maxOutputTokens` → cut-off/blank replies; fixed with
  `thinkingConfig: { thinkingBudget: 0 }` + `maxOutputTokens: 600`. Keep thinking OFF for short replies.
  Model `gemini-2.5-flash` (verified current free model via web search). Component
  `src/components/Coach.jsx` — collapsible purple strip (Coach colours from CLAUDE.md:
  `#3A2470`/`#F1ECF8`/`#D8CBEE`/`#5A3AA0`), placed under Carryover in `App.jsx`. Collapsed:
  sparkle + "Ask your coach" + Ask button. Expanded: editable pre-filled suggestion + Send,
  gentle "Coach is thinking…" loading, kind errors ("Coach is resting — try again later" on 429).
  Sends question + a MINIMAL today summary (open priorities/tasks titles, daily habit titles, plan
  times — nothing extra, per privacy note).
  - **KEY SAFETY / where the key lives:** key is `GEMINI_API_KEY` in `.env` (gitignored, NO `VITE_`
    prefix → never bundled to browser). Server-side logic in `server/coach.js`; exposed via a Vite
    dev-server endpoint `/api/coach` (added in `vite.config.js` via `loadEnv` + a small middleware
    plugin). Browser calls `/api/coach`; the key never reaches the client. **At deploy time:** move
    `server/coach.js` into a real serverless function (Vercel/Netlify) or Supabase Edge Function,
    key in the host's secret store. User still needs to paste their free key into `.env` + restart.
  - **"Plan my day" → add to Plan (✅ done 2026-06-22, tested by user — works).** New `getCoachSchedule()`
    in `server/coach.js` asks Gemini for a **structured JSON** schedule (array of `{time, title}`)
    using `responseMimeType: 'application/json'` + `responseSchema` (ARRAY of OBJECT), thinking off.
    Context in the prompt: UGC creator, filming best ~10:00–14:00 daylight, group similar work, real
    gaps, keep existing plan items. Parsed safely server-side (bad/empty JSON → `kind:'parse'` → 422
    → friendly "Coach couldn't read that — try again"). Routed via the SAME `/api/coach` endpoint
    using a `mode:'schedule'` field (vite.config branches). Coach UI (`Coach.jsx`): a **"Plan my day"**
    button (in both collapsed strip and expanded view) → shows a **preview list with checkboxes**
    (all ticked) → **"Add to Plan"** inserts ONLY the ticked items into `time_blocks` for **today**
    (never deletes/overwrites). After adding it dispatches `window` event `routinely-plan-changed`;
    `Plan.jsx` listens and reloads so new events appear immediately. No schema change. Coach purple +
    card style reused. Verified server-side returns good JSON; user still to test the UI flow.
- **Visual redesign (card-based): ✅ done (2026-06-21), tested by user — looks good.** Matches the
  REVISED CLAUDE.md design. App bg now warm grey `#F4F2EE`. Every section is a **white Card**
  (`src/components/Card.jsx`: rounded-2xl, thin border, very subtle shadow, icon + BOLD accent
  label). Section icons in `src/components/icons.jsx`. New accent colours per the updated colour
  table; pastels now only on inner elements (checkboxes / plan cards / reflection dots). Input fields
  use a light `#F4F2EE` fill so they're visible on white. **Layout** (`App.jsx`, `max-w-3xl`): on
  `sm`+ → left col = Priorities + Tasks stacked, right col = Daily; Plan full-width; Notes +
  Reflection side by side (equal height via `items-stretch`, and Notes textarea now FILLS its card —
  scrolls internally — instead of auto-growing); single stacked column on phone. Carryover + Coach
  stay slim strips.
  - **Decisions:** kept **BOLD** labels (user's earlier choice, overrides CLAUDE.md "nothing bold").
    Used the subtle card shadow (CLAUDE.md contradicts itself; went with the card spec). **Skipped**
    the header "Coach pill top-right" (already have the Coach strip) — offered, user passed.

---

## What's set up so far (the scaffold)

**Tech installed**
- React 19 (the UI library)
- Vite 8 (dev server + build tool)
- Tailwind CSS 4 (styling, via the `@tailwindcss/vite` plugin — no separate config file needed)
- Supabase JS client 2 (`@supabase/supabase-js`)

**Files created**
- `index.html` — the single page the browser loads.
- `src/main.jsx` — entry point; starts React and renders `App`.
- `src/App.jsx` — placeholder screen ("Scaffold is working"). To be replaced when features start.
- `src/index.css` — loads Tailwind; sets warm off-white background `#FCFBF9`, light mode.
- `src/lib/supabase.js` — the shared Supabase connection. Reads keys from `.env`. Warns in the
  console (doesn't crash) if keys are missing.
- `vite.config.js` — enables React + Tailwind.
- `.env` — private, empty placeholders for Supabase keys (git-ignored).
- `.env.example` — template showing which keys are needed.
- `.gitignore` — keeps `node_modules`, `.env`, build output, and OS junk out of git.
- `package.json` — scripts: `npm run dev`, `npm run build`, `npm run preview`.

**How to run it:** `npm run dev`, then open the local URL it prints (usually http://localhost:5173).

---

## Decisions

- **2026-06-14 — Built scaffold manually instead of via `npm create vite`.** The interactive
  project creator couldn't be driven in the automated shell, so the standard Vite files were
  written by hand. The result is identical to a normal Vite React (JavaScript) project.
- **2026-06-14 — Used latest tool versions (Vite 8, Tailwind 4, React 19).** Pinning Vite to 6
  caused a version conflict with `@vitejs/plugin-react` (which needs Vite 8); letting npm pick
  latest resolved it cleanly.
- **2026-06-14 — Tailwind 4 setup uses the Vite plugin + `@import "tailwindcss"`** in `index.css`,
  so there is no `tailwind.config.js` or PostCSS file. This is the current Tailwind 4 approach.
- **2026-06-14 — Supabase: no project created yet.** Connection code is in place with placeholder
  keys. App runs fine without them. Next time we work on Supabase, the user needs to create a free
  project at supabase.com and paste the Project URL + anon key into `.env`.
  *(Resolved same day: project created, keys added, connection verified.)*
- **2026-06-14 — Privacy: simple, no login.** User chose no auth for now (personal single-user app).
  Tables use RLS with permissive "allow all" policies. Can add a login later to tighten this.
- **2026-06-14 — Schema additions beyond the data model (user approved):** one-per-day uniqueness on
  `notes.date` and `reflections.date`, and one-per-task-per-day uniqueness on
  `recurring_task_log (recurring_task_id, date)`. Prevents duplicates and helps the daily-reset logic.
  Full schema saved at `supabase/schema.sql` (safe to re-run).
- **2026-06-14 — Task list colour (not in CLAUDE.md's design table).** The Task list had no colour
  or layout home in the design system. Decided: **soft lavender** (`#EDE6F3` / `#6E5A87` / `#463459`),
  placed **full-width below** the Priorities/Daily row. **Green stays reserved for Plan** (user chose
  this when a green Task list was considered). Completed tasks drop to the bottom (like Daily).

---

## Session wrap-up — 2026-06-14 (session 1)

**What we did:** Built Routinely from nothing to a fully working day-view app.
- Scaffold (React 19 + Vite 8 + Tailwind 4), Supabase connected, all 7 tables created.
- All six feature sections live and saving to Supabase: Daily (now grouped by editable
  categories: Film/Edit/Post/Scroll), Priorities, Tasks, Plan (with future scheduling + edit),
  Notes, Reflection (5-circle rating).
- Carryover strip ("INCOMPLETE") for yesterday's unfinished items.
- Full layout pass: every section = bold title above a coloured box, all aligned.

**Status: Steps 1–10 done and user-tested. Steps 11–12 not started.**

**To pick up next time:**
1. **Step 11 — PWA:** make it installable on iPhone home screen (manifest, icons, service worker
   for offline). This is the "turn it into a real app" step.
2. **Step 12 — Polish:** loading/empty states, small fixes. Also tidy the repeated `todayStr()`
   helper (duplicated in 6 components — pull into a shared `src/lib/date.js`).

**To run the app next time:** `npm run dev`, open http://localhost:5173. `.env` already has the
Supabase keys. The dev server from this session was stopped at session end.

**Open design notes (not blocking):** titles are bold (diverges from CLAUDE.md's "no bold" rule —
user wants it); Plan has future-scheduling + card layout beyond the original spec. All intentional.

---

## Session wrap-up — 2026-06-16 (session 2)

**What we did:** Step 11 (PWA setup) + an animated splash screen + started Step 12 polish.
- PWA configured (vite-plugin-pwa: manifest, offline service worker, placeholder icon). Works on
  Mac (Chrome install + offline). NOT on iPhone yet — needs HTTPS deployment.
- Animated splash screen built + preview page (`/splash.html`). User happy with the look.
- Step 12 polish: calmer loading (done), save-failed banner (built, needs offline test).

**First thing to do next time:** user still needs to **test the save-failed banner** (offline test —
see Step 12 entry above). Then it can be marked done.

**Also requested (not yet specified):** user wants to **add something to the app's main "Today"
screen** (confirmed they mean the in-app view, not the iPhone home screen) — but hadn't said WHAT
yet when we stopped. Ask them what to add (greeting / quote / progress summary / etc.).

**Then, outstanding before iPhone install (user said they have changes to make first):**
1. Wire the splash into the real app startup (show on open → fade → reveal app). Splash component
   ready, takes optional `onDone`; currently only on the preview page.
2. Make the PWA icon match the splash's "all-4-ticked" final frame (currently plain blue checklist
   placeholder in `public/`).
3. Deploy to HTTPS (Vercel/Netlify) so it installs on iPhone with offline support.

**Preview URLs:** app = http://localhost:5173/ ; splash preview = http://localhost:5173/splash.html

---

## Session wrap-up — 2026-06-22 (session ~5)

**What we did (across recent sessions):** the app is feature-complete and polished.
- **Coach** (Gemini): ask + persisted daily reply + dismiss-on-×; **"Plan my day"** → structured-JSON
  schedule → checkbox preview → "Add to Plan" (adds to today's `time_blocks`, never deletes).
- **Visual redesign:** white cards on warm grey, icon + bold accent labels, two-column layout.
- **Plan:** day-pills (Today + next days + far-date picker), per-day events.
- **Notes/Reflection** equal height. **Save-failed banner** tested (works). **Calmer loading** done.
- **Real app icon** generated from code ("all-4-ticked" motif) at 1024 + resized; wired into manifest.

**Status:** All features + Step 12 polish done & user-tested. PWA set up (works on Mac).

**To pick up next time (agreed order):**
1. **Wire the splash into real app startup** — show `<Splash onDone=…>` on open, then reveal the app.
   Splash component ready (`src/components/Splash.jsx`, takes `onDone`, ~3.4s); currently only on
   `/splash.html`. Plan: in `App.jsx`, gate the app behind a `showSplash` state, hide splash on
   `onDone` (maybe only once per session via `sessionStorage`).
2. **Deploy to HTTPS (Vercel/Netlify)** → installs on iPhone. MUST convert `server/coach.js` into a
   real serverless function (e.g. `/api/coach`) with `GEMINI_API_KEY` in the host's secrets (it
   currently runs only via the Vite dev middleware). Then the Coach + Plan-my-day work online.
3. Smaller leftovers: favicon; tidy duplicated `todayStr()` into `src/lib/date.js`.

**To run next time:** `npm run dev`, open http://localhost:5173. `.env` has Supabase + Gemini keys.
Dev server was stopped at break.
