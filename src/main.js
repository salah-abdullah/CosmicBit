import { createApp } from 'vue'
import App from './App.vue'

import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import { createVuetify } from 'vuetify'
import { router } from './router'

// Components and directives are auto-imported by vite-plugin-vuetify.
const vuetify = createVuetify({
  icons: {
    defaultSet: 'mdi'
  }
})

createApp(App).use(router).use(vuetify).mount('#app')
