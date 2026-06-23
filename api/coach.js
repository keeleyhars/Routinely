// Vercel serverless function for the Coach (production).
// In local dev, the Vite middleware in vite.config.js handles /api/coach instead;
// both reuse the same logic in server/coach.js. The key comes from the host's
// environment (process.env.GEMINI_API_KEY) — never from the browser.
import { getCoachReply, getCoachSchedule } from '../server/coach.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method' })
    return
  }

  const apiKey = process.env.GEMINI_API_KEY

  try {
    const { mode, question, summary } = req.body || {}
    if (mode === 'schedule') {
      const items = await getCoachSchedule({ summary, apiKey })
      res.status(200).json({ items })
    } else {
      const reply = await getCoachReply({ question, summary, apiKey })
      res.status(200).json({ reply })
    }
  } catch (e) {
    const status =
      e.kind === 'missing-key' ? 503 : e.kind === 'parse' ? 422 : 500
    res.status(status).json({ error: e.kind || 'error' })
  }
}
