import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Loading from './Loading'
import { notifyError } from '../lib/notify'
import Card from './Card'
import { DailyIcon } from './icons'

// Today's date as "YYYY-MM-DD", using LOCAL time (not UTC) so the day
// doesn't flip at the wrong moment in the evening.
function todayStr() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Daily colours, from the design system in CLAUDE.md.
const ACCENT = '#934E6E' // label
const TEXT = '#5A3848'
const CHECK = '#B07A92' // checkbox
const FIELD = '#F4F2EE' // input background on the white card

export default function DailyRecurring() {
  const today = todayStr()

  const [categories, setCategories] = useState([]) // recurring_categories rows
  const [tasks, setTasks] = useState([]) // active recurring_tasks rows
  const [doneToday, setDoneToday] = useState({}) // { [taskId]: true/false }
  const [loading, setLoading] = useState(true)

  // Draft text for the "add task" input under each category, keyed by category id.
  const [newTaskByCat, setNewTaskByCat] = useState({})
  const [newCategory, setNewCategory] = useState('')

  // Category being renamed, and its draft name.
  const [editingCatId, setEditingCatId] = useState(null)
  const [editCatName, setEditCatName] = useState('')

  // Load categories, tasks, and which tasks are ticked today.
  async function load() {
    setLoading(true)

    const { data: catRows, error: e0 } = await supabase
      .from('recurring_categories')
      .select('*')
      .order('sort_order')

    const { data: taskRows, error: e1 } = await supabase
      .from('recurring_tasks')
      .select('*')
      .eq('active', true)
      .order('sort_order')

    const { data: logRows, error: e2 } = await supabase
      .from('recurring_task_log')
      .select('recurring_task_id, completed')
      .eq('date', today)

    if (e0 || e1 || e2) console.error('Could not load daily tasks:', e0 || e1 || e2)

    setCategories(catRows || [])
    setTasks(taskRows || [])
    const map = {}
    for (const row of logRows || []) map[row.recurring_task_id] = row.completed
    setDoneToday(map)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  // Tick / untick a task for today (recorded against today's date).
  async function toggle(task) {
    const next = !doneToday[task.id]
    setDoneToday((prev) => ({ ...prev, [task.id]: next }))

    const { error } = await supabase
      .from('recurring_task_log')
      .upsert(
        { recurring_task_id: task.id, date: today, completed: next },
        { onConflict: 'recurring_task_id,date' }
      )

    if (error) {
      console.error('Could not save tick:', error)
      notifyError()
      setDoneToday((prev) => ({ ...prev, [task.id]: !next }))
    }
  }

  // Add a task under a given category.
  async function addTask(categoryId) {
    const title = (newTaskByCat[categoryId] || '').trim()
    if (!title) return

    const inCat = tasks.filter((t) => t.category_id === categoryId)
    const nextOrder = inCat.length
      ? Math.max(...inCat.map((t) => t.sort_order)) + 1
      : 0

    const { data, error } = await supabase
      .from('recurring_tasks')
      .insert({ title, sort_order: nextOrder, active: true, category_id: categoryId })
      .select()
      .single()

    if (error) {
      console.error('Could not add task:', error)
      notifyError()
      return
    }
    setTasks((prev) => [...prev, data])
    setNewTaskByCat((prev) => ({ ...prev, [categoryId]: '' }))
  }

  // Remove a task (mark inactive so history stays intact).
  async function removeTask(task) {
    setTasks((prev) => prev.filter((t) => t.id !== task.id))
    const { error } = await supabase
      .from('recurring_tasks')
      .update({ active: false })
      .eq('id', task.id)
    if (error) {
      console.error('Could not remove task:', error)
      notifyError()
      load()
    }
  }

  // Add a new category.
  async function addCategory(e) {
    e.preventDefault()
    const name = newCategory.trim()
    if (!name) return

    const nextOrder = categories.length
      ? Math.max(...categories.map((c) => c.sort_order)) + 1
      : 0

    const { data, error } = await supabase
      .from('recurring_categories')
      .insert({ name, sort_order: nextOrder })
      .select()
      .single()

    if (error) {
      console.error('Could not add category:', error)
      notifyError()
      return
    }
    setCategories((prev) => [...prev, data])
    setNewCategory('')
  }

  function startRename(cat) {
    setEditingCatId(cat.id)
    setEditCatName(cat.name)
  }

  // Save a renamed category.
  async function saveCatName(cat) {
    const name = editCatName.trim()
    setEditingCatId(null)
    if (!name || name === cat.name) return

    setCategories((prev) =>
      prev.map((c) => (c.id === cat.id ? { ...c, name } : c))
    )
    const { error } = await supabase
      .from('recurring_categories')
      .update({ name })
      .eq('id', cat.id)
    if (error) {
      console.error('Could not rename category:', error)
      notifyError()
      load()
    }
  }

  // Delete a category (and its tasks). Asks first, since it's destructive.
  async function deleteCategory(cat) {
    const ok = window.confirm(
      `Delete "${cat.name}" and all its daily tasks? This can't be undone.`
    )
    if (!ok) return

    setCategories((prev) => prev.filter((c) => c.id !== cat.id))
    setTasks((prev) => prev.filter((t) => t.category_id !== cat.id))
    const { error } = await supabase
      .from('recurring_categories')
      .delete()
      .eq('id', cat.id)
    if (error) {
      console.error('Could not delete category:', error)
      notifyError()
      load()
    }
  }

  // Tasks for one category: unticked first, ticked dropped to the bottom.
  function tasksFor(categoryId) {
    return tasks
      .filter((t) => t.category_id === categoryId)
      .sort((a, b) => {
        const da = doneToday[a.id] ? 1 : 0
        const db = doneToday[b.id] ? 1 : 0
        if (da !== db) return da - db
        return a.sort_order - b.sort_order
      })
  }

  // One task row (checkbox + title + remove).
  function taskRow(task) {
    const done = !!doneToday[task.id]
    return (
      <li key={task.id} className="flex items-center gap-3 py-1.5">
        <button
          type="button"
          onClick={() => toggle(task)}
          aria-label={done ? 'Mark not done' : 'Mark done'}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors"
          style={{ borderColor: CHECK, backgroundColor: done ? CHECK : 'transparent' }}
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
  }

  // Tasks left over with no category (e.g. added before categories existed).
  const uncategorised = tasks.filter((t) => !t.category_id)

  return (
    <Card accent={ACCENT} icon={<DailyIcon />} label="Daily">
        {loading ? (
          <Loading color={ACCENT} />
        ) : (
          <>
            {categories.map((cat) => (
              <div key={cat.id} className="mb-4">
                {/* Category subheading (rename / delete) */}
                {editingCatId === cat.id ? (
                  <input
                    value={editCatName}
                    autoFocus
                    onChange={(e) => setEditCatName(e.target.value)}
                    onBlur={() => saveCatName(cat)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveCatName(cat)
                      if (e.key === 'Escape') setEditingCatId(null)
                    }}
                    className="mb-1 w-full rounded-[8px] bg-[#F4F2EE] px-2 py-1 text-sm font-medium outline-none"
                    style={{ color: ACCENT }}
                  />
                ) : (
                  <div className="mb-1 flex items-center gap-2">
                    <h3
                      className="text-sm font-medium"
                      style={{ color: ACCENT }}
                    >
                      {cat.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => startRename(cat)}
                      aria-label={`Rename ${cat.name}`}
                      className="shrink-0 opacity-30 transition-opacity hover:opacity-70"
                      style={{ color: ACCENT }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-3.5 w-3.5"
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
                      onClick={() => deleteCategory(cat)}
                      aria-label={`Delete ${cat.name}`}
                      className="shrink-0 text-base leading-none opacity-30 transition-opacity hover:opacity-70"
                      style={{ color: ACCENT }}
                    >
                      ×
                    </button>
                  </div>
                )}

                {/* Tasks in this category */}
                <ul className="flex flex-col">{tasksFor(cat.id).map(taskRow)}</ul>

                {/* Add a task to this category (press Enter) */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    addTask(cat.id)
                  }}
                >
                  <input
                    type="text"
                    value={newTaskByCat[cat.id] || ''}
                    onChange={(e) =>
                      setNewTaskByCat((prev) => ({ ...prev, [cat.id]: e.target.value }))
                    }
                    placeholder="+ Add task"
                    className="mt-1 w-full rounded-[8px] bg-[#F4F2EE] px-2 py-1.5 text-sm outline-none placeholder:opacity-50"
                    style={{ color: TEXT }}
                  />
                </form>
              </div>
            ))}

            {/* Any tasks left without a category */}
            {uncategorised.length > 0 && (
              <div className="mb-4">
                <h3 className="mb-1 text-sm font-medium" style={{ color: ACCENT, opacity: 0.7 }}>
                  Other
                </h3>
                <ul className="flex flex-col">{uncategorised.map(taskRow)}</ul>
              </div>
            )}

            {/* Add a new category (press Enter) */}
            <form onSubmit={addCategory} className="mt-2 border-t pt-3" style={{ borderColor: '#0000001a' }}>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="+ New category"
                className="w-full rounded-[8px] bg-[#F4F2EE] px-2 py-1.5 text-sm font-medium outline-none placeholder:opacity-50"
                style={{ color: ACCENT }}
              />
            </form>
          </>
        )}
    </Card>
  )
}
