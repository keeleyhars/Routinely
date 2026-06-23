import { useEffect, useState } from 'react'

// A gentle banner that appears briefly when a save fails, then fades away.
// Listens for the 'routinely-error' event sent by notifyError().
export default function SaveError() {
  const [message, setMessage] = useState('')

  useEffect(() => {
    let timer
    function onError(e) {
      setMessage(e.detail || "Couldn't save.")
      clearTimeout(timer)
      timer = setTimeout(() => setMessage(''), 4000)
    }
    window.addEventListener('routinely-error', onError)
    return () => {
      window.removeEventListener('routinely-error', onError)
      clearTimeout(timer)
    }
  }, [])

  if (!message) return null

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-4 z-[60] mx-auto w-fit max-w-[90%] rounded-[12px] px-4 py-2.5 text-sm"
      style={{ backgroundColor: '#F7E2E0', color: '#7A2C25', border: '1px solid #E8C4C0' }}
    >
      {message}
    </div>
  )
}
