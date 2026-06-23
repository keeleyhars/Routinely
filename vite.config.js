import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { getCoachReply, getCoachSchedule } from './server/coach.js'

// A tiny dev-server endpoint for the Coach. It runs server-side (Node), so the
// Gemini key (read from .env, no VITE_ prefix) is never sent to the browser.
function coachApiPlugin(apiKey) {
  return {
    name: 'coach-api',
    configureServer(server) {
      server.middlewares.use('/api/coach', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          return res.end()
        }
        let body = ''
        req.on('data', (chunk) => (body += chunk))
        req.on('end', async () => {
          res.setHeader('Content-Type', 'application/json')
          try {
            const payload = JSON.parse(body || '{}')
            if (payload.mode === 'schedule') {
              const items = await getCoachSchedule({ summary: payload.summary, apiKey })
              res.statusCode = 200
              res.end(JSON.stringify({ items }))
            } else {
              const reply = await getCoachReply({
                question: payload.question,
                summary: payload.summary,
                apiKey,
              })
              res.statusCode = 200
              res.end(JSON.stringify({ reply }))
            }
          } catch (e) {
            res.statusCode =
              e.kind === 'missing-key' ? 503 : e.kind === 'parse' ? 422 : 500
            res.end(JSON.stringify({ error: e.kind || 'error' }))
          }
        })
      })
    },
  }
}

// Vite config: React, Tailwind, the Coach endpoint, and PWA.
export default defineConfig(({ mode }) => {
  // Load .env so we can read GEMINI_API_KEY on the server side (3rd arg '' = all vars).
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      tailwindcss(),
      coachApiPlugin(env.GEMINI_API_KEY),
      VitePWA({
        // Keep the installed app up to date automatically.
        registerType: 'autoUpdate',
        // Make the PWA active in `npm run dev` too, so it's easy to test.
        devOptions: { enabled: true },
        includeAssets: ['apple-touch-icon.png'],
        manifest: {
          name: 'Routinely',
          short_name: 'Routinely',
          description: 'Plan your day, track priorities, and reflect.',
          theme_color: '#FCFBF9',
          background_color: '#FCFBF9',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          icons: [
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: 'pwa-1024x1024.png', sizes: '1024x1024', type: 'image/png' },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
      }),
    ],
  }
})
