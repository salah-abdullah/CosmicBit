import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import cesium from 'vite-plugin-cesium'
import vuetify from 'vite-plugin-vuetify'
import path from 'path'

export default defineConfig({
  plugins: [vue(), vuetify({ autoImport: true }), cesium()],
  define: {
    CESIUM_BASE_URL: JSON.stringify('/cesium')
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    port: 4000,
    proxy: {
      // Dev-only: forward satellite data requests to CelesTrak
      '/celestrak': {
        target: 'https://celestrak.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/celestrak/, '')
      },
      // SatNOGS sends no CORS headers either
      '/satnogs': {
        target: 'https://db.satnogs.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/satnogs/, '')
      },
      // AMSAT sends no CORS headers, so browsers can only reach it through the proxy
      '/amsat': {
        target: 'https://www.amsat.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/amsat/, '')
      }
    }
  }
})
