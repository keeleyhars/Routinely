import { useEffect } from 'react'
import './Splash.css'

// The 4 list items: section colour + bar width (slightly varied for a natural look).
const ITEMS = [
  { color: '#7CA0CE', width: 62 }, // blue
  { color: '#D88AAC', width: 48 }, // pink
  { color: '#8FB573', width: 56 }, // green
  { color: '#E0C36B', width: 40 }, // yellow
]

// Greeting fades in first, then items tick 0.6s apart; total run (incl. hold
// + fade-out) is ~3.9s.
const TOTAL_MS = 3900

// Greeting that changes with the time of day.
function greetingFor(date = new Date()) {
  const h = date.getHours()
  if (h >= 5 && h < 12) return 'Good morning'
  if (h >= 12 && h < 18) return 'Good afternoon'
  return 'Good evening'
}

export default function Splash({ onDone }) {
  // When used for real (later), call onDone once the animation has finished.
  useEffect(() => {
    if (!onDone) return
    const t = setTimeout(onDone, TOTAL_MS)
    return () => clearTimeout(t)
  }, [onDone])

  return (
    <div className="splash">
      <div className="splash-content">
        <p className="splash-greeting">{greetingFor()}</p>
        <ul className="splash-list">
        {ITEMS.map((item, i) => (
          <li
            key={i}
            className="splash-item"
            style={{
              '--c': item.color,
              '--w': `${item.width}px`,
              '--delay': `${0.5 + i * 0.6}s`,
            }}
          >
            <span className="splash-box">
              <svg
                className="splash-tick"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </span>
            <span className="splash-bar" />
          </li>
        ))}
        </ul>
      </div>
    </div>
  )
}
