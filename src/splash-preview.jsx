import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Splash from './components/Splash.jsx'

// A tiny page just for previewing the splash in isolation, with a Replay button.
// (The real app is not affected by this file.)
function Preview() {
  const [runId, setRunId] = useState(0)
  return (
    <div style={{ minHeight: '100vh', background: '#F4F2EE' }}>
      {/* key changes on replay, which restarts the animation from the top */}
      <Splash key={runId} />
      <button
        onClick={() => setRunId((n) => n + 1)}
        style={{
          position: 'fixed',
          bottom: 24,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 60,
          padding: '8px 18px',
          borderRadius: 9999,
          border: 'none',
          background: '#4A6285',
          color: 'white',
          fontSize: 14,
          cursor: 'pointer',
        }}
      >
        Replay
      </button>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<Preview />)
