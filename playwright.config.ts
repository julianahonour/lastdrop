import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  workers: 1,
  use: { baseURL:'http://127.0.0.1:4174' },
  webServer: {
    command:'npm run rehearsal',
    url:'http://127.0.0.1:4174',
    timeout:60_000,
  },
})
