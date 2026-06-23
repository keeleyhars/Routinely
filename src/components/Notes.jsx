import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import Loading from './Loading'
import Card from './Card'
import { NotesIcon } from './icons'

// Today's date as "YYYY-MM-DD" in LOCAL time.
function todayStr() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Notes colours, from the design system in CLAUDE.md.
const ACCENT = '#947634'
const TEXT = '#6E5A20'
const FIELD = '#F4F2EE'

export default function Notes() {
  const today = todayStr()

  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('') // '', 'Saving…', 'Saved'
  const saveTimer = useRef(null)

  // Load today's note (there's at most one per day).
  async function load() {
    setLoading(true)
    const { data, error } = await supabase
      .from('notes')
      .select('content')
      .eq('date', today)
      .maybeSingle()

    if (error) console.error('Could not load note:', error)
    setContent(data?.content || '')
    setLoading(false)
  }

  useEffect(() => {
    load()
    // Clear any pending save timer when this section goes away.
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [])

  // Save the note for today (one row per date, so we upsert on the date).
  async function save(text) {
    setStatus('Saving…')
    const { error } = await supabase
      .from('notes')
      .upsert({ date: today, content: text }, { onConflict: 'date' })

    if (error) {
      console.error('Could not save note:', error)
      setStatus('Could not save')
      return
    }
    setStatus('Saved')
  }

  // As the user types: update the box, then save shortly after they stop.
  function onChange(e) {
    const text = e.target.value
    setContent(text)
    setStatus('')
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => save(text), 700)
  }

  // Clicking away saves straight away (no need to wait for the timer).
  function onBlur() {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    save(content)
  }

  const statusEl = status ? (
    <span className="text-xs" style={{ color: ACCENT, opacity: 0.7 }}>
      {status}
    </span>
  ) : null

  return (
    <Card accent={ACCENT} icon={<NotesIcon />} label="Notes" action={statusEl}>
      {loading ? (
        <Loading color={ACCENT} />
      ) : (
        <textarea
          value={content}
          onChange={onChange}
          onBlur={onBlur}
          placeholder="Jot down anything…"
          className="min-h-[120px] w-full flex-1 resize-none overflow-y-auto rounded-[12px] px-3 py-2.5 text-[15px] outline-none placeholder:opacity-50"
          style={{ backgroundColor: FIELD, color: TEXT }}
        />
      )}
    </Card>
  )
}
