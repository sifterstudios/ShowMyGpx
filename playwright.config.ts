import { defineConfig, devices } from '@playwright/test';
import { localSupabase, SITE_URL } from './tests/support/local.ts';

const local = localSupabase();

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: process.env.CI ? 4 : 6,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { channel: 'chrome', baseURL: SITE_URL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npx vite build --outDir node_modules/.tmp/e2e && npx vite preview --outDir node_modules/.tmp/e2e --host 127.0.0.1 --port 4173 --strictPort',
    url: SITE_URL,
    env: {
      VITE_SUPABASE_URL: local.API_URL,
      VITE_SUPABASE_ANON_KEY: local.ANON_KEY,
      VITE_GOOGLE_MAPS_KEY: 'mocked',
      VITE_MAPILLARY_TOKEN: 'mocked',
      VITE_OPERATOR: 'Example Operator',
      VITE_SUPPORT_EMAIL: 'support@example.com',
    },
  },
});
