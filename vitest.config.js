import { defineConfig } from 'vitest/config'
import path from 'path'

// Kept separate from vite.config.js so tests don't load the Vuetify plugin.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  test: {
    // jsdom provides localStorage, which useSettings reads at import time
    environment: 'jsdom',
    include: ['src/**/*.test.js'],
    coverage: {
      provider: 'v8',
      include: ['src/services/**', 'src/stores/**'],
      exclude: ['src/**/*.test.js'],
      reporter: ['text-summary', 'text']
    }
  }
})
