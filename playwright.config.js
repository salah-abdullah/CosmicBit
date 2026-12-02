import { defineConfig, devices } from '@playwright/test'

const PORT = 4000
const isCI = Boolean(process.env.CI)

// Smoke tests run against the Vite dev server with all network calls mocked (see e2e/fixtures.js).
export default defineConfig({
  testDir: './e2e',
  // The dev server compiles each lazy route on first visit, so allow for a slow cold start
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure'
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Software WebGL so the globe renders on machines and CI runners without a GPU
        launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
      }
    }
  ],
  webServer: {
    command: 'npm run dev',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !isCI,
    timeout: 120_000
  }
})
