import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  timeout: 70000,
  expect: { timeout: 16000 },
  workers: 1,
  use: {
    baseURL: process.env.REUNION_URL || 'http://localhost:4192/',
    channel: process.env.REUNION_BROWSER || 'chrome',
    launchOptions: {
      args: [
        '--use-fake-device-for-media-stream',
        '--use-fake-ui-for-media-stream',
        '--enable-unsafe-swiftshader',
      ],
    },
    viewport: { width: 1440, height: 960 },
  },
  webServer: process.env.REUNION_URL
    ? undefined
    : {
        command: 'npm run preview -- --port 4192 --strictPort',
        url: 'http://localhost:4192/',
        reuseExistingServer: false,
      },
})
