// Server-side Coach logic. This runs on the server only — the Gemini API key
// never reaches the browser. Used by the Vite dev endpoint now, and can be
// reused as a serverless function when the app is deployed.

const MODEL = 'gemini-2.5-flash' // current free Gemini Flash model

const SYSTEM_PROMPT =
  'You are a calm, practical daily-planning coach for a UGC creator with ' +
  'irregular hours. Reply with ONLY 3 to 6 short, direct bullet points, each ' +
  'on its own line starting with "- ". No intro, no closing sentence, no ' +
  'markdown bold or headings. Each bullet is one concise, actionable ' +
  'instruction the person can glance at during the day. Use the day summary ' +
  'to be specific (e.g. reference real tasks and plan times).'

// Ask Gemini for coaching advice. Throws an Error with a `.kind` we can map to
// a friendly message: 'missing-key', 'rate-limit', or 'error'.
export async function getCoachReply({ question, summary, apiKey }) {
  if (!apiKey) {
    const e = new Error('No Gemini key set')
    e.kind = 'missing-key'
    throw e
  }

  const userText =
    `Today's plan:\n${summary || '(nothing added yet)'}\n\n` +
    `Question: ${question}`

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userText }] }],
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 600,
          // Turn off the model's internal "thinking" so the token budget goes
          // to the actual answer (otherwise short replies get cut off / blank).
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    }
  )

  if (!res.ok) {
    const e = new Error(`Gemini error ${res.status}`)
    // 429 = too many requests / daily free limit reached.
    e.kind = res.status === 429 ? 'rate-limit' : 'error'
    throw e
  }

  const data = await res.json()
  const reply =
    data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text)
      .join('')
      .trim() || ''

  if (!reply) {
    const e = new Error('Empty reply')
    e.kind = 'error'
    throw e
  }
  return reply
}

const SCHEDULE_PROMPT =
  'You are a daily-planning coach for a UGC (user-generated content) creator with ' +
  'irregular hours. Propose a realistic timed schedule for TODAY from the summary. ' +
  'Guidance: filming is best in good daylight (~10:00–14:00); group similar work together; ' +
  'leave realistic gaps and short breaks; keep it achievable. Keep any existing plan items ' +
  'at their given times and build the rest around them. Return 4–10 blocks. Use 24-hour ' +
  '"HH:MM" times and short titles.'

// Ask Gemini for a structured schedule: an array of { time, title }.
// Throws an Error with `.kind`: 'missing-key' | 'rate-limit' | 'parse' | 'error'.
export async function getCoachSchedule({ summary, apiKey }) {
  if (!apiKey) {
    const e = new Error('No Gemini key set')
    e.kind = 'missing-key'
    throw e
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SCHEDULE_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: `Today's info:\n${summary || '(nothing yet)'}` }] }],
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 800,
          thinkingConfig: { thinkingBudget: 0 },
          // Force a clean JSON array so the app can read it reliably.
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                time: { type: 'STRING' },
                title: { type: 'STRING' },
              },
              required: ['time', 'title'],
            },
          },
        },
      }),
    }
  )

  if (!res.ok) {
    const e = new Error(`Gemini error ${res.status}`)
    e.kind = res.status === 429 ? 'rate-limit' : 'error'
    throw e
  }

  const data = await res.json()
  const text =
    data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('').trim() || ''

  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    const e = new Error('Could not parse schedule JSON')
    e.kind = 'parse'
    throw e
  }

  // Keep only well-formed { time: "HH:MM", title } entries.
  const items = (Array.isArray(parsed) ? parsed : [])
    .map((x) => ({
      time: String(x?.time || '').slice(0, 5),
      title: String(x?.title || '').trim(),
    }))
    .filter((x) => /^\d{2}:\d{2}$/.test(x.time) && x.title)

  if (!items.length) {
    const e = new Error('No usable schedule items')
    e.kind = 'parse'
    throw e
  }
  return items
}
