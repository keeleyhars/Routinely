# CLAUDE.md — Routinely

This file gives you (Claude Code) the full context for this project. Read it at the
start of every session before doing anything.

---

## The project

**Routinely** is a daily planning app — a personal productivity tool that combines a
daily schedule, task lists, notes, and an end-of-day reflection on one screen.

- **Platform:** PWA (Progressive Web App), installable on iPhone home screen
- **Goal:** Help me plan my day, stay on top of priorities, and reflect on how it went
- **Audience:** Just me — a single user, personal use

## About me (the user)

- I'm a UGC creator with irregular work hours, juggling multiple client projects plus
  personal life, so the app needs to handle unpredictable days.
- **I am a beginner at coding.** Explain things in plain language, step by step. Don't
  assume I know technical terms — define them simply the first time you use them.
- I'm building this with your help via Claude Code on a MacBook Air M3.

## How I want you to work with me

- **Explain before you act.** Tell me what you're about to do in plain language before
  you do it, especially anything that creates or changes files.
- **One step at a time.** Build one feature, let me test it, then move on. Don't build
  several things at once.
- **Ask, don't assume.** If something is unclear or underspecified, ask me before writing
  code. Never make silent assumptions about what I want.
- **Simplest solution first.** Build the simplest thing that works. Don't add extra
  features, abstractions, or "flexibility" I didn't ask for.
- **Flag uncertainty.** If you're not sure about an approach, a library, or a fact, say so
  before proceeding. "I'm not certain about this" is always better than a confident guess.
- **No filler.** Skip "Great question!" / "Absolutely!" type openers. Start with the answer.

## Scope & safety rules (important)

- **Stay in scope.** Only change the files, functions, and code directly related to the
  task I asked for. Do not refactor, rename, reorganise, or "improve" anything else, even
  if you think it'd be better. If you spot something worth fixing, mention it at the end —
  don't touch it without asking.
- **Confirm before anything destructive.** Before deleting a file, overwriting existing
  code, dropping database tables/records, or anything that can't easily be undone: stop,
  tell me exactly what will be affected, and wait for me to say yes.
- **Never act externally without my yes.** Don't deploy, push to production, run database
  migrations, or send anything external without my explicit confirmation in the moment.
  "You mentioned this earlier" doesn't count — I have to say yes right then.
- **Tell me what changed.** After any task, give me a short summary: which files you
  touched, what you changed in each, and anything that needs my attention.

## Tech stack — always use these, don't suggest alternatives unless I ask

- **Language:** JavaScript (React)
- **Framework:** React (set up with Vite)
- **Styling:** Tailwind CSS
- **Database / backend:** Supabase
- **Package manager:** npm
- **App type:** PWA (installable on iPhone)

If something in the stack looks like the wrong tool for a job, flag it — but use it anyway
unless I say otherwise.

---

## Features (version 1)

Build these one at a time, in this order.

0. **Carryover** — a small strip at the very top (under the date) showing any tasks left
   incomplete from the previous day. Compact (ideally one line), only shown when there's
   actually something to carry over. Styled as a small soft-red box so it stands out gently.

1. **Daily recurring tasks** — a checklist of things I do every day. When I tick one off,
   it gets crossed out and drops to the bottom of the list. The list resets (everything
   unticked) automatically each new day.

2. **Priorities** — a fixed space for 3–4 important tasks for the day.

3. **Task list** — a general to-do list for ad-hoc, non-recurring tasks for the day.

4. **Plan** — items with a specific time (meetings, filming, calls). Each has a time and a
   title, sorted by time. **Supports any day, not just today:** a row of day pills at the
   top (Today, then the next few days, plus a way to pick a further date) lets me view and
   add events to other days of the week. Each event is tied to a date (the `time_blocks`
   table already has a `date` field, so no schema change needed).

5. **Notes** — a small free-text box for thoughts during the day.

6. **Reflection** — an end-of-day productivity rating shown as **5 circles** that fill in
   (tap to rate 1–5), plus a small free-text box to write thoughts about the day.

7. **Coach (free, in-app AI via Gemini)** — a built-in assistant that helps me run my day
   efficiently. It appears as a slim card near the top, under the carryover strip. It has a
   small uppercase "Coach" label with a sparkle icon, then a single row: an input pre-filled
   with a suggested question (e.g. "What's the best order for my day?") and an "Ask" button
   in coach purple. Sending calls the **free Google Gemini API** (Gemini Flash) with my
   question + a summary of today's priorities, tasks, daily list, and plan times, and shows
   the reply in the card. Replies stay short and practical. Free, runs in-app (no
   copy-paste). See technical notes below.

---

## Data model (starting point)

- `recurring_tasks`: id, title, sort_order, active
- `recurring_task_log`: id, recurring_task_id, date, completed
- `tasks`: id, title, completed, date, created_at
- `priorities`: id, title, completed, date, sort_order (max 4 per date)
- `time_blocks`: id, title, start_time, date
- `notes`: id, date, content
- `reflections`: id, date, productivity_score (1–5), notes

> Note: the **Carryover** strip doesn't need its own table — it's worked out by looking up
> incomplete `tasks` and `priorities` from the previous day's date.

---

## Design system

The look is **calm, minimal, spacious, glanceable**. Lots of whitespace. Light mode.

### Layout

The app uses a polished, card-based layout (updated from the original flat-blocks version):

- **App background:** warm grey `#F4F2EE` (slightly darker than the cards, so cards stand out).
- A simple header at the top: small grey date, then "Today" in larger text. A small "Coach"
  pill sits top-right.
- A slim **Carryover** strip sits under the header (see features).
- A slim **Coach** strip sits under the carryover (see AI Coach section).
- **Two balanced columns:** left column has Priorities (top) and Tasks (below) stacked;
  right column has Daily. This removes the dead space next to the short Priorities box.
- **Plan** sits full-width below the columns.
- **Notes and Reflection** sit side by side (two columns) at the bottom.
- On a narrow phone screen, all columns collapse into a single stacked column.

### Cards (the professional look)

Every section is its own card:
- White background `#FFFFFF`, rounded corners (16px), padding ~16px 18px.
- A soft, subtle shadow (e.g. `0 1px 3px rgba(0,0,0,0.04)`) and a thin `0.5px` light border.
- A small label at the top: an icon + the section name in its accent colour, uppercase,
  small, letter-spaced.
- Pastel colours are used for small elements inside (checkboxes, plan rows, reflection
  dots) — not as full-card background blocks.

### Colours

App background: `#F4F2EE`. Use the deeper, more prominent accent colours below (not washed
out). Pastels stay for the small inner elements.

| Section     | Accent / label | Inner elements                                  |
|-------------|----------------|-------------------------------------------------|
| Carryover   | `#9E3B33` red  | strip bg `#F7E2E0`, text `#7A2C25`              |
| Coach       | `#3A2470` purple| strip bg `#F1ECF8`, border `#D8CBEE`, button `#5A3AA0` |
| Priorities  | `#37557D` blue | checkbox outline `#7C97BD`, text `#2C3E59`      |
| Tasks       | `#5A4A82` purple| checkbox `#9A8BBD`, text `#3D3357`             |
| Daily       | `#934E6E` plum | checkbox `#B07A92`, text `#5A3848`              |
| Plan        | `#4E7340` green| item bg `#E4EEDC`, item text `#3C5630`, day pill (active) `#5C7E4E` |
| Notes       | `#947634` gold | text `#6E5A20`                                  |
| Reflection  | `#A65A26` orange| filled dot `#D07B3C`, empty dot outline `#E0B591` |

- **Checkboxes (Daily, Tasks):** circular. Empty = coloured outline. Completed = filled with
  a white tick, item crossed out and faded, dropped to the bottom of its list.
- **Reflection rating:** 5 circles. Filled = `#D07B3C`. Empty = `#E0B591` outline.

### Feel

- Two font weights only: regular and medium. Nothing heavy or bold.
- Sentence case everywhere — no ALL CAPS except the small section labels.
- No gradients, no drop shadows, no neon. Flat and clean.

### App icon & splash screen (the "list ticking off" motif)

A vertical list of 4 items. Each item = a small circular checkbox on the left + a short
rounded bar on the right (a task). The 4 items use the section colours in this order:
blue `#7CA0CE`, pink `#D88AAC`, green `#8FB573`, yellow `#E0C36B`. Bars are 10px tall with
fully rounded ends and slightly different widths (roughly 62, 48, 56, 40px), on the
`#FCFBF9` background, inside a rounded square.

- **App icon (static):** use the "all four ticked" frame — all 4 checkboxes filled with
  white ticks next to their bars. **Generate this from code (SVG → PNG) — don't ask me for
  an image file.** Export the PNG sizes the PWA manifest needs (incl. a 1024×1024 master)
  and wire them into the manifest so iPhone uses it on "Add to Home Screen".
- **Splash / loading screen (animated):** the same list, centred, with items ticking off
  one at a time top to bottom (~0.6s apart) — each checkbox fills with its colour and a
  white tick appears, its bar brightens from faded to full. Hold the finished state
  briefly, then fade out into the app. Gentle, calm motion only (CSS animations). Build
  this at the PWA/polish stage, once the app screens exist.

---

## Coach — technical notes (free, in-app via Google Gemini)

- The coach calls the **free Google Gemini API** (Gemini Flash via Google AI Studio). The
  free tier needs no credit card and resets daily — far more capacity than personal use
  needs. This is not Claude; Gemini Flash is plenty for day-planning advice.
- **Get the key:** I create a free key at aistudio.google.com (Google sign-in, no card).
- **Key safety (do first, then stop):** the Gemini key must NEVER be in front-end code,
  visible in the browser, or committed to GitHub. Before writing any code that uses it,
  explain my simple options and recommend the safest (e.g. a small serverless function that
  holds the key). Store it in `.env` (already gitignored); confirm `.env` is gitignored.
- **Privacy:** the Gemini free tier may use sent data to improve Google's models. Keep the
  data summary minimal — only today's relevant items, nothing extra personal.
- **Model name:** check the current free Gemini Flash model name before building (names
  change, e.g. `gemini-2.5-flash`).
- **Errors:** gentle loading state; kind handling if it fails or hits the daily limit.
- Use the coach's purple from the colour table.
- (If I ever want Claude-quality answers instead, that would mean the paid Claude API — but
  the free Gemini version is the current plan.)

---

## Memory & continuity

Keep a file called **MEMORY.md** in this folder.

- Read MEMORY.md at the start of every session before doing anything.
- After any significant decision (about features, design, approach, or structure), add a
  short entry with: the date, what was decided, and why.
- When I say "session end" or "let's stop here", write a short summary to MEMORY.md: what
  we worked on, what's finished, what's in progress, and what to pick up next time.
- Never contradict a logged decision without flagging it to me first.

---

## Build order (reference)

1. Project scaffold (React + Vite + Tailwind, light mode, Supabase connected)
2. Supabase tables (from the data model above)
3. Daily recurring tasks (incl. the daily reset logic — the trickiest part)
4. Priorities
5. Task list
6. Plan (timed items)
7. Notes
8. Reflection (5-circle rating + text)
9. Carryover strip (incomplete items from yesterday)
10. Full day-view layout (pull it all together, apply the design system)
11. Visual redesign — card-based layout, two balanced columns, week-aware Plan, coach card (look only)
12. Coach — free in-app AI assistant via Google Gemini (Gemini Flash)
13. PWA setup (installable on iPhone, offline support, app icon generated from code)
14. Splash / loading screen (animated list motif)
15. Polish (loading states, empty states, small fixes)
