import { createApp } from 'vue'
import App from './App.vue'

import 'vuetify/styles'
// Space Grotesk for the CosmicBit wordmark, bundled with the app: loading it from Google
// Fonts would send every visitor's IP address to Google
import '@fontsource/space-grotesk/400.css'
import '@fontsource/space-grotesk/700.css'
import { createVuetify } from 'vuetify'
// Vuetify has no Kurmanji messages, so its own component text falls back to English there
import { en, de, es, fr, ar } from 'vuetify/locale'
import { router } from './router'
import { i18n, loadLocale } from './i18n'
import { useSettings } from './composables/useSettings'
import { pinia } from './stores/pinia'
import { VueQueryPlugin } from '@tanstack/vue-query'
import { queryClient } from './plugins/queryClient'
import { icons } from './plugins/icons'
import { reportUnexpectedError } from './composables/useAppError'

// Components and directives are auto-imported by vite-plugin-vuetify.
const vuetify = createVuetify({
  icons,
  // Built-in component text (pagination, "No data available", ...); App.vue switches it
  locale: {
    locale: 'en',
    fallback: 'en',
    messages: { en, de, es, fr, ar },
    // Mirrors the layout (drawer side, paddings, icons) for right-to-left languages
    rtl: { ar: true }
  }
})

// Fetch the saved language before the first render so the page does not flash English
void loadLocale(useSettings().settings.locale).then(() => {
  const app = createApp(App)
  // Last line of defence for errors thrown in components, watchers and lifecycle hooks
  app.config.errorHandler = (error, _instance, info) => reportUnexpectedError(error, info)
  app.use(pinia).use(VueQueryPlugin, { queryClient }).use(router).use(i18n).use(vuetify).mount('#app')
})
