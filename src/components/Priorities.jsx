import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Loading from './Loading'
import { notifyError } from '../lib/notify'
import Card from './Card'
import { PrioritiesIcon } from './icons'

// Today's date as "YYYY-MM-DD" in LOCAL time.
function todayStr() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Priorities colours, from the design system in CLAUDE.md.
const ACCENT = '#37557D' // label + button
const CHECK = '#7C97BD' // checkbox
const TEXT = '#2C3E59'
const FIELD = '#F4F2EE' // input background on the white card
const MAX = 4 // at most 4 priorities per day

export default function Priorities() {
  const today = todayStr()

  const [items, setItems] = useState([]) // priorities rows for today
  const [loading, setLoading] = useState(true)
  const [newTitle, setNewTitle] = useState('')

  // Load today's priorities, in order.
  async function load() {
    setLoading(true)
    const { data, error } = await supabase
      .from('priorities')
      .select('*')
      .eq('date', today)
      .order('sort_order')

    if (error) console.error('Could not load priorities:', error)
    setItems(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  // Tick / untick. Completion is stored right on the row.
  async function toggle(item) {
    const next = !item.completed
    setItems((prev) =>
      prev.map((p) => (p.id === item.id ? { ...p, completed: next } : p))
    )

    const { error } = await supabase
      .from('priorities')
      .update({ completed: next })
      .eq('id', item.id)

    if (error) {
      console.error('Could not save tick:', error)
      notifyError()
      setItems((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, completed: !next } : p))
      )
    }
  }

  // Add a priority (only if we have fewer than 4).
  async function addItem(e) {
    e.preventDefault()
    const title = newTitle.trim()
    if (!title || items.length >= MAX) return

    const nextOrder = items.length
      ? Math.max(...items.map((i) => i.sort_order)) + 1
      : 0

    const { data, error } = await supabase
      .from('priorities')
      .insert({ title, date: today, completed: false, sort_order: nextOrder })
      .select()
      .single()

    if (error) {
      console.error('Could not add priority:', error)
      notifyError()
      return
    }
    setItems((prev) => [...prev, data])
    setNewTitle('')
  }

  // Remove a priority for today.
  async function removeItem(item) {
    setItems((prev) => prev.filter((p) => p.id !== item.id))
    const { error } = await supabase.from('priorities').delete().eq('id', item.id)
    if (error) {
      console.error('Could not remove priority:', error)
      notifyError()
      load()
    }
  }

  const full = items.length >= MAX

  return (
    <Card accent={ACCENT} icon={<PrioritiesIcon />} label="Priorities">
      {loading ? (
        <Loading color={CHECK} />
      ) : items.length === 0 ? (
        <p className="text-sm" style={{ color: CHECK }}>
          No priorities set — add up to {MAX} below.
        </p>
      ) : (
        <ul className="flex flex-col">
          {items.map((item) => {
            const done = !!item.completed
            return (
              <li key={item.id} className="flex items-center gap-3 py-2">
                {/* Circular checkbox */}
                <button
                  type="button"
                  onClick={() => toggle(item)}
                  aria-label={done ? 'Mark not done' : 'Mark done'}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors"
                  style={{
                    borderColor: CHECK,
                    backgroundColor: done ? CHECK : 'transparent',
                  }}
                >
                  {done && (
                    <svg
                      viewBox="0 0 24 24"
                      className="h-3.5 w-3.5"
                      fill="none"
                      stroke="white"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>

                {/* Title */}
                <span
                  onClick={() => toggle(item)}
                  className="flex-1 cursor-pointer select-none text-[15px]"
                  style={{
                    color: TEXT,
                    textDecoration: done ? 'line-through' : 'none',
                    opacity: done ? 0.5 : 1,
                  }}
                >
                  {item.title}
                </span>

                {/* Remove */}
                <button
                  type="button"
                  onClick={() => removeItem(item)}
                  aria-label="Remove priority"
                  className="shrink-0 text-lg leading-none opacity-30 transition-opacity hover:opacity-70"
                  style={{ color: ACCENT }}
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {/* Add a priority — hidden once we reach the max of 4 */}
      {!full && (
        <form onSubmit={addItem} className="mt-3 flex gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add a priority…"
            className="min-w-0 flex-1 rounded-[10px] px-3 py-2 text-[15px] outline-none placeholder:opacity-50"
            style={{ color: TEXT, backgroundColor: FIELD }}
          />
          <button
            type="submit"
            className="shrink-0 rounded-[10px] px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: ACCENT }}
          >
            Add
          </button>
        </form>
      )}
    </Card>
  )
}
