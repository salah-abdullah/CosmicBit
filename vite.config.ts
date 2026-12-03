import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import path from 'path'

export default defineConfig({
  plugins: [vue(), vuetify({ autoImport: true })],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  build: {
    rollupOptions: {
      output: {
        // three.js and globe.gl cache separately in the browser, so a globe.gl update keeps three.js cached
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three'
          if (
            id.includes('/node_modules/chart.js/') ||
            id.includes('/node_modules/chartjs-plugin-annotation/')
          )
            return 'chartjs'
          if (id.includes('/node_modules/globe.gl/') || id.includes('/node_modules/three-globe/'))
            return 'globe-gl'
        }
      }
    }
  },
  server: {
    port: 4000,
    proxy: {
      // Dev-only: SatNOGS sends no CORS headers (CelesTrak does, so it needs no proxy)
      '/satnogs': {
        target: 'https://db.satnogs.org',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/satnogs/, '')
      },
      // AMSAT sends no CORS headers, so browsers can only reach it through the proxy
      '/amsat': {
        target: 'https://www.amsat.org',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/amsat/, '')
      }
    }
  }
})
