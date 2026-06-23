import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Loading from './Loading'
import { notifyError } from '../lib/notify'
import Card from './Card'
import { TasksIcon } from './icons'

// Today's date as "YYYY-MM-DD" in LOCAL time.
function todayStr() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Tasks colours, from the design system in CLAUDE.md.
const ACCENT = '#5A4A82' // label + button
const CHECK = '#9A8BBD' // checkbox
const TEXT = '#3D3357'
const FIELD = '#F4F2EE'

export default function TaskList() {
  const today = todayStr()

  const [tasks, setTasks] = useState([]) // tasks rows for today
  const [loading, setLoading] = useState(true)
  const [newTitle, setNewTitle] = useState('')

  // Load today's tasks.
  async function load() {
    setLoading(true)
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('date', today)
      .order('created_at')

    if (error) console.error('Could not load tasks:', error)
    setTasks(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  // Tick / untick. Completion is stored right on the row.
  async function toggle(task) {
    const next = !task.completed
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, completed: next } : t))
    )

    const { error } = await supabase
      .from('tasks')
      .update({ completed: next })
      .eq('id', task.id)

    if (error) {
      console.error('Could not save tick:', error)
      notifyError()
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, completed: !next } : t))
      )
    }
  }

  // Add a task.
  async function addTask(e) {
    e.preventDefault()
    const title = newTitle.trim()
    if (!title) return

    const { data, error } = await supabase
      .from('tasks')
      .insert({ title, date: today, completed: false })
      .select()
      .single()

    if (error) {
      console.error('Could not add task:', error)
      notifyError()
      return
    }
    setTasks((prev) => [...prev, data])
    setNewTitle('')
  }

  // Remove a task.
  async function removeTask(task) {
    setTasks((prev) => prev.filter((t) => t.id !== task.id))
    const { error } = await supabase.from('tasks').delete().eq('id', task.id)
    if (error) {
      console.error('Could not remove task:', error)
      notifyError()
      load()
    }
  }

  // Unfinished first (oldest first), completed dropped to the bottom.
  const ordered = [...tasks].sort((a, b) => {
    const ca = a.completed ? 1 : 0
    const cb = b.completed ? 1 : 0
    if (ca !== cb) return ca - cb
    return new Date(a.created_at) - new Date(b.created_at)
  })

  return (
    <Card accent={ACCENT} icon={<TasksIcon />} label="Tasks">
      {loading ? (
        <Loading color={CHECK} />
      ) : ordered.length === 0 ? (
        <p className="text-sm" style={{ color: CHECK }}>
          No tasks yet — add one below.
        </p>
      ) : (
        <ul className="flex flex-col">
          {ordered.map((task) => {
            const done = !!task.completed
            return (
              <li key={task.id} className="flex items-center gap-3 py-2">
                {/* Circular checkbox */}
                <button
                  type="button"
                  onClick={() => toggle(task)}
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
                  onClick={() => toggle(task)}
                  className="flex-1 cursor-pointer select-none text-[15px]"
                  style={{
                    color: TEXT,
                    textDecoration: done ? 'line-through' : 'none',
                    opacity: done ? 0.5 : 1,
                  }}
                >
                  {task.title}
                </span>

                {/* Remove */}
                <button
                  type="button"
                  onClick={() => removeTask(task)}
                  aria-label="Remove task"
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

      {/* Add a task */}
      <form onSubmit={addTask} className="mt-3 flex gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a task…"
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
