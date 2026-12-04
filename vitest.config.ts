import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import path from 'path'

// Kept separate from vite.config.ts so tests don't load the Vuetify plugin.
// The Vue plugin is only here so component tests can import .vue files.
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  test: {
    // jsdom provides localStorage, which useSettings reads at import time
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/services/**', 'src/stores/**'],
      exclude: ['src/**/*.test.ts'],
      reporter: ['text-summary', 'text']
    }
  }
})
