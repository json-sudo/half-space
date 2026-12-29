import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const everyLine = { statements: 100, branches: 100, functions: 100, lines: 100 }

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/testSetup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/main.tsx', 'src/testSetup.ts'],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
        'src/plan/**': everyLine,
        'src/movement/**': everyLine,
      },
    },
  },
})
