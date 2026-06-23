import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Coach colours, from the design system in CLAUDE.md.
const STRIP_BG = '#F1ECF8'
const BORDER = '#D8CBEE'
const ACCENT = '#3A2470'
const BUTTON = '#5A3AA0'
const BODY = '#3D3357'

const SUGGESTION =
  "What's the most efficient order for my day, and when's the best time to film?"

function todayStr() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatTime(t) {
  if (!t) return ''
  const [h, m] = t.split(':')
  const hour = Number(h)
  const period = hour < 12 ? 'am' : 'pm'
  return `${(hour % 12 || 12)}:${m} ${period}`
}

// A small, kind message for each kind of failure.
function messageFor(kind) {
  if (kind === 'missing-key')
    return "Coach isn't connected yet — add your Gemini key to .env and restart."
  if (kind === 'rate-limit') return 'Coach is resting — try again later.'
  if (kind === 'parse') return "Coach couldn't read that — try again."
  return "Coach couldn't answer just now — try again in a moment."
}

// A sparkle icon.
function Sparkle({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={ACCENT} aria-hidden="true">
      <path d="M12 2c.45 3.2 1.8 4.55 5 5-3.2.45-4.55 1.8-5 5-.45-3.2-1.8-4.55-5-5 3.2-.45 4.55-1.8 5-5z" />
      <path d="M19 13c.22 1.6.9 2.28 2.5 2.5-1.6.22-2.28.9-2.5 2.5-.22-1.6-.9-2.28-2.5-2.5 1.6-.22 2.28-.9 2.5-2.5z" />
    </svg>
  )
}

// Today's reply is kept in the browser under this key, so it stays during the
// day and starts fresh tomorrow.
const storageKey = `routinely-coach-${todayStr()}`

export default function Coach() {
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState(SUGGESTION)
  const [loading, setLoading] = useState(false)
  const [reply, setReply] = useState('')
  const [error, setError] = useState('')

  // "Plan my day" state
  const [planLoading, setPlanLoading] = useState(false)
  const [planError, setPlanError] = useState('')
  const [schedule, setSchedule] = useState(null) // [{ time, title, checked }] preview
  const [adding, setAdding] = useState(false)
  const [addedMsg, setAddedMsg] = useState('')

  // On open: restore today's saved reply (if any) and tidy up older days.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw) {
        const saved = JSON.parse(raw)
        if (saved.reply) {
          setQuestion(saved.question || SUGGESTION)
          setReply(saved.reply)
          setOpen(true) // show it so it's there to glance at
        }
      }
      // Remove previous days' coach replies.
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i)
        if (k && k.startsWith('routinely-coach-') && k !== storageKey) {
          localStorage.removeItem(k)
        }
      }
    } catch {
      // localStorage unavailable — fine, replies just won't persist.
    }
  }, [])

  // Build a minimal summary of today (titles + plan times only — nothing extra).
  async function buildSummary() {
    const today = todayStr()
    const [pri, tsk, daily, plan] = await Promise.all([
      supabase.from('priorities').select('title, completed').eq('date', today),
      supabase.from('tasks').select('title, completed').eq('date', today),
      supabase.from('recurring_tasks').select('title').eq('active', true),
      supabase
        .from('time_blocks')
        .select('title, start_time')
        .eq('date', today)
        .order('start_time'),
    ])

    const lines = []
    const openPri = (pri.data || []).filter((p) => !p.completed).map((p) => p.title)
    if (openPri.length) lines.push(`Priorities: ${openPri.join(', ')}`)
    const openTsk = (tsk.data || []).filter((t) => !t.completed).map((t) => t.title)
    if (openTsk.length) lines.push(`Tasks: ${openTsk.join(', ')}`)
    const dailyTitles = (daily.data || []).map((d) => d.title)
    if (dailyTitles.length) lines.push(`Daily habits: ${dailyTitles.join(', ')}`)
    const planLines = (plan.data || []).map(
      (b) => `${formatTime(b.start_time)} ${b.title}`
    )
    if (planLines.length) lines.push(`Scheduled: ${planLines.join('; ')}`)
    return lines.join('\n')
  }

  async function send() {
    const q = question.trim()
    if (!q || loading) return
    setLoading(true)
    setError('')
    setReply('')
    try {
      const summary = await buildSummary()
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, summary }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(messageFor(data.error))
        return
      }
      const data = await res.json()
      setReply(data.reply || '')
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({ question: q, reply: data.reply || '' })
        )
      } catch {
        // Saving is best-effort; ignore if storage is unavailable.
      }
    } catch {
      setError("Couldn't reach the coach — check your connection.")
    } finally {
      setLoading(false)
    }
  }

  // Ask Gemini to propose a timed schedule for today (structured JSON).
  async function planMyDay() {
    if (planLoading) return
    setPlanLoading(true)
    setPlanError('')
    setSchedule(null)
    setAddedMsg('')
    try {
      const summary = await buildSummary()
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'schedule', summary }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setPlanError(messageFor(data.error))
        return
      }
      const data = await res.json()
      const items = (data.items || []).map((it) => ({
        time: it.time,
        title: it.title,
        checked: true,
      }))
      if (!items.length) {
        setPlanError("Coach couldn't read that — try again.")
        return
      }
      setSchedule(items)
    } catch {
      setPlanError("Couldn't reach the coach — check your connection.")
    } finally {
      setPlanLoading(false)
    }
  }

  function toggleScheduleItem(idx) {
    setSchedule((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, checked: !s.checked } : s))
    )
  }

  // Save the ticked items as real Plan events for today. Only adds — never
  // overwrites or deletes existing plan items.
  async function addToPlan() {
    const chosen = (schedule || []).filter((s) => s.checked)
    if (!chosen.length || adding) return
    setAdding(true)
    setPlanError('')
    try {
      const today = todayStr()
      const rows = chosen.map((s) => ({
        title: s.title,
        start_time: s.time,
        date: today,
      }))
      const { error: insErr } = await supabase.from('time_blocks').insert(rows)
      if (insErr) {
        setPlanError("Couldn't add to Plan — try again.")
        return
      }
      setSchedule(null)
      setAddedMsg(`Added ${chosen.length} to your Plan.`)
      // Let the Plan card know to reload so the new events appear.
      window.dispatchEvent(new Event('routinely-plan-changed'))
    } catch {
      setPlanError("Couldn't add to Plan — try again.")
    } finally {
      setAdding(false)
    }
  }

  // Closing with × dismisses today's reply for good (won't return on refresh).
  function closeCoach() {
    setOpen(false)
    setReply('')
    setError('')
    setQuestion(SUGGESTION)
    setSchedule(null)
    setPlanError('')
    setAddedMsg('')
    try {
      localStorage.removeItem(storageKey)
    } catch {
      // ignore
    }
  }

  // Collapsed: a slim strip.
  if (!open) {
    return (
      <div
        className="mb-4 flex items-center gap-3 rounded-[14px] border px-4 py-3"
        style={{ backgroundColor: STRIP_BG, borderColor: BORDER }}
      >
        <Sparkle />
        <span className="min-w-0 flex-1 truncate text-[15px]" style={{ color: ACCENT }}>
          Ask your coach
        </span>
        <button
          type="button"
          onClick={() => {
            setOpen(true)
            planMyDay()
          }}
          className="shrink-0 rounded-[10px] border bg-white px-2.5 py-1.5 text-sm font-medium transition-opacity hover:opacity-90"
          style={{ color: BUTTON, borderColor: BORDER }}
        >
          Plan my day
        </button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="shrink-0 rounded-[10px] px-3 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: BUTTON }}
        >
          Ask
        </button>
      </div>
    )
  }

  // Expanded: editable question + send + reply.
  return (
    <div
      className="mb-4 rounded-[14px] border px-4 py-3"
      style={{ backgroundColor: STRIP_BG, borderColor: BORDER }}
    >
      <div className="mb-2 flex items-center gap-2">
        <Sparkle />
        <span
          className="flex-1 text-xs font-bold uppercase tracking-wide"
          style={{ color: ACCENT }}
        >
          Coach
        </span>
        <button
          type="button"
          onClick={closeCoach}
          aria-label="Close coach"
          className="shrink-0 text-lg leading-none opacity-40 transition-opacity hover:opacity-80"
          style={{ color: ACCENT }}
        >
          ×
        </button>
      </div>

      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        rows={3}
        placeholder="Ask the coach about your day…"
        className="w-full resize-none rounded-[10px] bg-white px-3 py-2 text-[15px] outline-none placeholder:opacity-50"
        style={{ color: BODY }}
      />

      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          onClick={planMyDay}
          disabled={planLoading}
          className="rounded-[10px] border bg-white px-3 py-1.5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ color: BUTTON, borderColor: BORDER }}
        >
          {planLoading ? 'Planning…' : 'Plan my day'}
        </button>
        <div className="flex-1" />
        <button
          type="button"
          onClick={send}
          disabled={loading || !question.trim()}
          className="rounded-[10px] px-4 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: BUTTON }}
        >
          {loading ? 'Sending…' : 'Send'}
        </button>
      </div>

      {planLoading && (
        <p className="mt-3 animate-pulse text-sm" style={{ color: ACCENT }}>
          Coach is planning your day…
        </p>
      )}

      {planError && !planLoading && (
        <p className="mt-3 text-sm" style={{ color: '#9E3B33' }}>
          {planError}
        </p>
      )}

      {addedMsg && !schedule && (
        <p className="mt-3 text-sm" style={{ color: ACCENT }}>
          {addedMsg}
        </p>
      )}

      {schedule && !planLoading && (
        <div className="mt-3 rounded-[10px] bg-white px-3 py-2.5">
          <p className="mb-2 text-sm" style={{ color: ACCENT }}>
            Proposed schedule — untick any you don't want:
          </p>
          <ul className="flex flex-col gap-1.5">
            {schedule.map((s, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={s.checked}
                  onChange={() => toggleScheduleItem(idx)}
                  className="h-4 w-4 shrink-0"
                  style={{ accentColor: BUTTON }}
                />
                <span
                  className="w-16 shrink-0 text-sm font-medium tabular-nums"
                  style={{ color: BODY }}
                >
                  {formatTime(s.time)}
                </span>
                <span className="flex-1 text-[15px]" style={{ color: BODY }}>
                  {s.title}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSchedule(null)}
              className="rounded-[10px] px-3 py-1.5 text-sm font-medium"
              style={{ color: ACCENT }}
            >
              Cancel
            </button>
            <div className="flex-1" />
            <button
              type="button"
              onClick={addToPlan}
              disabled={adding || !schedule.some((s) => s.checked)}
              className="rounded-[10px] px-4 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: BUTTON }}
            >
              {adding ? 'Adding…' : 'Add to Plan'}
            </button>
          </div>
        </div>
      )}

      {loading && (
        <p className="mt-3 animate-pulse text-sm" style={{ color: ACCENT }}>
          Coach is thinking…
        </p>
      )}

      {error && !loading && (
        <p className="mt-3 text-sm" style={{ color: '#9E3B33' }}>
          {error}
        </p>
      )}

      {reply && !loading && (
        <div
          className="mt-3 whitespace-pre-wrap rounded-[10px] bg-white px-3 py-2.5 text-[15px] leading-relaxed"
          style={{ color: BODY }}
        >
          {reply}
        </div>
      )}
    </div>
  )
}
