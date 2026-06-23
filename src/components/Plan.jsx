import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import Loading from './Loading'
import { notifyError } from '../lib/notify'
import Card from './Card'
import { PlanIcon } from './icons'

// "YYYY-MM-DD" in LOCAL time, from a Date.
function dateStr(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function todayStr() {
  return dateStr(new Date())
}

// Parse "YYYY-MM-DD" back into a local Date (no timezone shift).
function localDate(ds) {
  const [y, m, d] = ds.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// Database time ("HH:MM:SS") → friendly "09:30 am".
function formatTime(t) {
  if (!t) return ''
  const [hStr, mStr] = t.split(':')
  const h = Number(hStr)
  const period = h < 12 ? 'am' : 'pm'
  const h12 = h % 12 || 12
  return `${String(h12).padStart(2, '0')}:${mStr} ${period}`
}

// Plan colours, from the design system in CLAUDE.md.
const GREEN_BG = '#E4EEDC' // event card background
const ACCENT = '#4E7340' // label + Add button + edit/delete icons
const TEXT = '#3C5630' // event time + title
const FIELD = '#F4F2EE' // add-form inputs on the white card
const PILL_ACTIVE = '#4E7340' // selected day pill
const PILL_BG = '#EDF2E6' // unselected day pill
const PILL_TEXT = '#4E7340' // text on unselected pill

export default function Plan() {
  const today = todayStr()

  const [items, setItems] = useState([]) // time_blocks rows for today + future
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(today) // which day pill is active

  // New-item form
  const [newTime, setNewTime] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const dateRef = useRef(null) // hidden input for the "pick a further date" control

  // Editing state (which card is being edited, and its draft values)
  const [editingId, setEditingId] = useState(null)
  const [editTime, setEditTime] = useState('')
  const [editTitle, setEditTitle] = useState('')

  // Open the calendar to pick a date further ahead.
  function openDatePicker() {
    const el = dateRef.current
    if (!el) return
    if (typeof el.showPicker === 'function') el.showPicker()
    else el.focus()
  }

  // Load plan items for today and any future days.
  async function load() {
    setLoading(true)
    const { data, error } = await supabase
      .from('time_blocks')
      .select('*')
      .gte('date', today)
      .order('date')
      .order('start_time')

    if (error) console.error('Could not load plan:', error)
    setItems(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
    // Reload when the Coach adds events via "Plan my day".
    function onChanged() {
      load()
    }
    window.addEventListener('routinely-plan-changed', onChanged)
    return () => window.removeEventListener('routinely-plan-changed', onChanged)
  }, [])

  // Add a timed item to the currently selected day.
  async function addItem(e) {
    e.preventDefault()
    const title = newTitle.trim()
    if (!newTime || !title) return

    const { data, error } = await supabase
      .from('time_blocks')
      .insert({ title, start_time: newTime, date: selectedDate })
      .select()
      .single()

    if (error) {
      console.error('Could not add plan item:', error)
      notifyError()
      return
    }
    setItems((prev) => [...prev, data])
    setNewTime('')
    setNewTitle('')
  }

  // Remove a plan item.
  async function removeItem(item) {
    setItems((prev) => prev.filter((i) => i.id !== item.id))
    const { error } = await supabase.from('time_blocks').delete().eq('id', item.id)
    if (error) {
      console.error('Could not remove plan item:', error)
      notifyError()
      load()
    }
  }

  // Start editing a card.
  function startEdit(item) {
    setEditingId(item.id)
    setEditTime(item.start_time.slice(0, 5)) // "HH:MM:SS" -> "HH:MM"
    setEditTitle(item.title)
  }

  function cancelEdit() {
    setEditingId(null)
  }

  // Save edits to time + title (the event stays on its own day).
  async function saveEdit(item) {
    const title = editTitle.trim()
    if (!editTime || !title) return

    const { data, error } = await supabase
      .from('time_blocks')
      .update({ start_time: editTime, title })
      .eq('id', item.id)
      .select()
      .single()

    if (error) {
      console.error('Could not save edit:', error)
      notifyError()
      return
    }
    setItems((prev) => prev.map((i) => (i.id === item.id ? data : i)))
    setEditingId(null)
  }

  // One event as its own green card — either showing, or being edited.
  // (A plain function, not a nested component, so edit inputs keep focus.)
  function renderCard(item) {
    const editing = editingId === item.id

    if (editing) {
      return (
        <li
          key={item.id}
          className="rounded-[12px] px-3 py-2.5"
          style={{ backgroundColor: GREEN_BG }}
        >
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <input
                type="time"
                value={editTime}
                onChange={(e) => setEditTime(e.target.value)}
                aria-label="Time"
                className="shrink-0 rounded-[10px] bg-white px-2 py-2 text-[15px] outline-none"
                style={{ color: TEXT }}
              />
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                aria-label="Title"
                className="min-w-0 flex-1 rounded-[10px] bg-white px-3 py-2 text-[15px] outline-none"
                style={{ color: TEXT }}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-[10px] px-3 py-1.5 text-sm font-medium"
                style={{ color: ACCENT }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => saveEdit(item)}
                className="rounded-[10px] px-3 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: ACCENT }}
              >
                Save
              </button>
            </div>
          </div>
        </li>
      )
    }

    return (
      <li
        key={item.id}
        className="flex items-center gap-3 rounded-[12px] px-3 py-2.5"
        style={{ backgroundColor: GREEN_BG }}
      >
        <span
          className="w-20 shrink-0 text-sm font-bold tabular-nums"
          style={{ color: TEXT }}
        >
          {formatTime(item.start_time)}
        </span>
        <span className="flex-1 text-[15px]" style={{ color: TEXT }}>
          {item.title}
        </span>
        <button
          type="button"
          onClick={() => startEdit(item)}
          aria-label="Edit event"
          className="shrink-0 opacity-40 transition-opacity hover:opacity-80"
          style={{ color: ACCENT }}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => removeItem(item)}
          aria-label="Delete event"
          className="shrink-0 text-lg leading-none opacity-40 transition-opacity hover:opacity-80"
          style={{ color: ACCENT }}
        >
          ×
        </button>
      </li>
    )
  }

  // The day pills: Today + the next 6 days, plus the selected far date if any.
  const pillDays = []
  for (let i = 0; i < 7; i++) {
    const d = new Date()
    d.setDate(d.getDate() + i)
    pillDays.push({
      date: dateStr(d),
      label: i === 0 ? 'Today' : d.toLocaleDateString('en-GB', { weekday: 'short' }),
    })
  }
  if (!pillDays.some((p) => p.date === selectedDate)) {
    pillDays.push({
      date: selectedDate,
      label: localDate(selectedDate).toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
      }),
    })
  }

  // Events for the selected day, earliest first.
  const dayItems = items
    .filter((i) => i.date === selectedDate)
    .sort((a, b) => (a.start_time < b.start_time ? -1 : a.start_time > b.start_time ? 1 : 0))

  function selectDay(date) {
    setSelectedDate(date)
    setEditingId(null)
  }

  return (
    <Card accent={ACCENT} icon={<PlanIcon />} label="Plan">
      {/* Day pills */}
      <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1">
        {pillDays.map((p) => {
          const active = p.date === selectedDate
          return (
            <button
              key={p.date}
              type="button"
              onClick={() => selectDay(p.date)}
              className="shrink-0 rounded-full px-3 py-1 text-sm transition-colors"
              style={
                active
                  ? { backgroundColor: PILL_ACTIVE, color: 'white' }
                  : { backgroundColor: PILL_BG, color: PILL_TEXT }
              }
            >
              {p.label}
            </button>
          )
        })}

        {/* Pick a further date */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={openDatePicker}
            aria-label="Pick another date"
            className="flex items-center rounded-full px-2.5 py-1.5 transition-colors"
            style={{ backgroundColor: PILL_BG, color: PILL_TEXT }}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </button>
          <input
            ref={dateRef}
            type="date"
            value={selectedDate}
            min={today}
            onChange={(e) => selectDay(e.target.value)}
            aria-label="Pick a date"
            className="pointer-events-none absolute bottom-0 left-0 h-0 w-0 opacity-0"
          />
        </div>
      </div>

      {/* Events for the selected day */}
      {loading ? (
        <Loading color="#A9C49A" />
      ) : dayItems.length === 0 ? (
        <p className="text-sm" style={{ color: ACCENT, opacity: 0.6 }}>
          Nothing planned — add a time and title below.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">{dayItems.map(renderCard)}</ul>
      )}

      {/* Add an event to the selected day */}
      <form onSubmit={addItem} className="mt-3 flex gap-2">
        <input
          type="time"
          value={newTime}
          onChange={(e) => setNewTime(e.target.value)}
          aria-label="Time"
          className="shrink-0 rounded-[10px] px-2 py-2 text-[15px] outline-none"
          style={{ color: TEXT, backgroundColor: FIELD }}
        />
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a plan item…"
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
    </Card>
  )
}
