import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Yesterday's date as "YYYY-MM-DD" in LOCAL time.
function yesterdayStr() {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Carryover colours, from the design system in CLAUDE.md.
const RED_BG = '#F7E2E0'
const ACCENT = '#9E3B33'
const TEXT = '#7A2C25'

export default function Carryover() {
  const [titles, setTitles] = useState([]) // incomplete titles from yesterday
  const [loading, setLoading] = useState(true)

  async function load() {
    const yesterday = yesterdayStr()

    // Incomplete priorities and tasks from yesterday.
    const { data: priorities, error: e1 } = await supabase
      .from('priorities')
      .select('title')
      .eq('date', yesterday)
      .eq('completed', false)

    const { data: tasks, error: e2 } = await supabase
      .from('tasks')
      .select('title')
      .eq('date', yesterday)
      .eq('completed', false)

    if (e1 || e2) console.error('Could not load carryover:', e1 || e2)

    setTitles([
      ...(priorities || []).map((p) => p.title),
      ...(tasks || []).map((t) => t.title),
    ])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  // Nothing to carry over (or still loading): show nothing at all.
  if (loading || titles.length === 0) return null

  return (
    <div
      className="mb-4 flex items-center gap-2 rounded-[12px] px-4 py-2.5"
      style={{ backgroundColor: RED_BG }}
    >
      {/* Small carryover arrow (an item carried over to today) */}
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 shrink-0"
        fill="none"
        stroke={ACCENT}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 4v7a4 4 0 0 0 4 4h12" />
        <polyline points="15 10 20 15 15 20" />
      </svg>
      <span
        className="shrink-0 text-xs font-bold uppercase tracking-wide"
        style={{ color: ACCENT }}
      >
        Incomplete
      </span>
      <span className="text-[14px]" style={{ color: TEXT }}>
        {titles.join(' · ')}
      </span>
    </div>
  )
}
