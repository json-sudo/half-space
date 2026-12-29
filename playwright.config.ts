import { defineConfig, devices } from '@playwright/test'

const address = 'http://localhost:4173'
const ignoreMachineProxy = { 'network.proxy.type': 0 }
const browsers = {
  chromium: devices['Desktop Chrome'],
  firefox: {
    ...devices['Desktop Firefox'],
    launchOptions: { firefoxUserPrefs: ignoreMachineProxy },
  },
  webkit: devices['Desktop Safari'],
}
const sizes = {
  mobile: { width: 390, height: 844 },
  desktop: { width: 1440, height: 900 },
}
const isCi = Boolean(process.env['CI'])

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCi,
  reporter: isCi ? [['html', { open: 'never' }]] : 'list',
  use: { baseURL: address, trace: 'retain-on-failure' },
  projects: Object.entries(browsers).flatMap(([browser, device]) =>
    Object.entries(sizes).map(([size, viewport]) => ({
      name: `${browser}-${size}`,
      use: { ...device, viewport },
    })),
  ),
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: address,
    reuseExistingServer: false,
  },
})
