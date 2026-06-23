import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import Loading from './Loading'
import Card from './Card'
import { ReflectionIcon } from './icons'

// Today's date as "YYYY-MM-DD" in LOCAL time.
function todayStr() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Reflection colours, from the design system in CLAUDE.md.
const ACCENT = '#A65A26'
const TEXT = '#7A431C'
const CIRCLE_FILLED = '#D07B3C'
const CIRCLE_EMPTY = '#E0B591'
const FIELD = '#F4F2EE'

export default function Reflection() {
  const today = todayStr()

  const [score, setScore] = useState(0) // 0 = not rated yet, otherwise 1–5
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('') // '', 'Saving…', 'Saved'
  const saveTimer = useRef(null)
  const boxRef = useRef(null)

  // Grow the thoughts box to fit its text.
  function autoResize() {
    const el = boxRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }

  // Load today's reflection (at most one per day).
  async function load() {
    setLoading(true)
    const { data, error } = await supabase
      .from('reflections')
      .select('productivity_score, notes')
      .eq('date', today)
      .maybeSingle()

    if (error) console.error('Could not load reflection:', error)
    setScore(data?.productivity_score || 0)
    setNotes(data?.notes || '')
    setLoading(false)
  }

  useEffect(() => {
    load()
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [])

  // Keep the thoughts box sized to its content.
  useEffect(() => {
    autoResize()
  }, [notes, loading])

  // Save both the score and the notes together (one row per date).
  async function save(scoreVal, notesVal) {
    setStatus('Saving…')
    const { error } = await supabase.from('reflections').upsert(
      {
        date: today,
        productivity_score: scoreVal === 0 ? null : scoreVal,
        notes: notesVal,
      },
      { onConflict: 'date' }
    )

    if (error) {
      console.error('Could not save reflection:', error)
      setStatus('Could not save')
      return
    }
    setStatus('Saved')
  }

  // Tap a circle to rate. Tapping the current rating again clears it.
  function rate(i) {
    const newScore = i === score ? 0 : i
    setScore(newScore)
    save(newScore, notes)
  }

  // Thoughts box: update, then save shortly after typing stops.
  function onNotesChange(e) {
    const text = e.target.value
    setNotes(text)
    setStatus('')
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => save(score, text), 700)
  }

  // Clicking away saves straight away.
  function onNotesBlur() {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    save(score, notes)
  }

  const statusEl = status ? (
    <span className="text-xs" style={{ color: ACCENT, opacity: 0.7 }}>
      {status}
    </span>
  ) : null

  return (
    <Card accent={ACCENT} icon={<ReflectionIcon />} label="Reflection" action={statusEl}>
      {loading ? (
        <Loading color={CIRCLE_EMPTY} />
      ) : (
        <>
          <p className="mb-3 text-center text-sm" style={{ color: TEXT }}>
            How productive was today?
          </p>

          {/* 5-circle productivity rating */}
          <div className="mb-3 flex items-center justify-center gap-3">
            {[1, 2, 3, 4, 5].map((i) => {
              const filled = i <= score
              const size = 36 // all circles the same size
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => rate(i)}
                  aria-label={`Rate ${i} out of 5`}
                  className="shrink-0 rounded-full border-2 transition-colors"
                  style={{
                    width: size,
                    height: size,
                    borderColor: filled ? CIRCLE_FILLED : CIRCLE_EMPTY,
                    backgroundColor: filled ? CIRCLE_FILLED : 'transparent',
                  }}
                />
              )
            })}
          </div>

          {/* Thoughts about the day */}
          <textarea
            ref={boxRef}
            value={notes}
            onChange={onNotesChange}
            onBlur={onNotesBlur}
            rows={1}
            placeholder="How did today go?"
            className="block w-full resize-none overflow-hidden rounded-[12px] px-3 py-2.5 text-[15px] outline-none placeholder:opacity-50"
            style={{ backgroundColor: FIELD, color: TEXT }}
          />
        </>
      )}
    </Card>
  )
}
