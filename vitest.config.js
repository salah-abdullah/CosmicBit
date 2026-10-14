import { defineConfig } from 'vitest/config'
import path from 'path'

// Kept separate from vite.config.js so tests don't load the Cesium and Vuetify plugins.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  test: {
    // jsdom provides localStorage, which useSettings reads at import time
    environment: 'jsdom',
    include: ['src/**/*.test.js']
  }
})
