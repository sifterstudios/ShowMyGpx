import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

const REQUIRED = [
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_ANON_KEY',
  'VITE_GOOGLE_MAPS_KEY',
]

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const missing = REQUIRED.filter((name) => !env[name])
  // A public build without these would ship broken sign-in or empty legal pages.
  if (command === 'build' && process.env.VERCEL_ENV === 'production' && missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`)
  }
  return {
    plugins: [react(), {
      // Sites that show link previews need the picture's full address.
      name: 'absolute-social-image',
      transformIndexHtml: (html) => {
        const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
        return host ? html.replace('content="/social.jpg"', `content="https://${host}/social.jpg"`) : html
      },
    }],
    resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
    server: { port: 3000 },
  }
})
