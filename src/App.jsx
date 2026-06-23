import { useEffect, useState } from 'react'
import Carryover from './components/Carryover'
import Coach from './components/Coach'
import Priorities from './components/Priorities'
import DailyRecurring from './components/DailyRecurring'
import TaskList from './components/TaskList'
import Plan from './components/Plan'
import Notes from './components/Notes'
import Reflection from './components/Reflection'
import SaveError from './components/SaveError'
import Splash from './components/Splash'

export default function App() {
  // Friendly date for the header, e.g. "Saturday 14 June".
  const dateLabel = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  // Show the animated splash once per app launch (not on every refresh
  // within the same session).
  const [showSplash, setShowSplash] = useState(() => {
    try {
      return !sessionStorage.getItem('routinely-splash-shown')
    } catch {
      return false
    }
  })

  useEffect(() => {
    if (showSplash) {
      try {
        sessionStorage.setItem('routinely-splash-shown', '1')
      } catch {
        // ignore
      }
    }
  }, [])

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-5">
          <p className="text-sm text-gray-400">{dateLabel}</p>
          <h1 className="text-3xl font-medium" style={{ color: '#2C3E59' }}>
            Today
          </h1>
        </header>

        <Carryover />

        <Coach />

        <div className="flex flex-col gap-4">
          {/* Top: left column (Priorities + Tasks stacked) | right column (Daily) */}
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-4">
              <Priorities />
              <TaskList />
            </div>
            <DailyRecurring />
          </div>

          {/* Plan full-width */}
          <Plan />

          {/* Notes and Reflection side by side (equal height) */}
          <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2">
            <Notes />
            <Reflection />
          </div>
        </div>
      </div>

      <SaveError />

      {/* Animated splash on launch — fades out to reveal the app */}
      {showSplash && <Splash onDone={() => setShowSplash(false)} />}
    </div>
  )
}
