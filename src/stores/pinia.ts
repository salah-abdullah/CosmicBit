import { createPinia } from 'pinia'

// One shared instance. main.js installs it on the app, and modules that run before the app
// exists (services/tle.js, i18n) pass it to the stores directly.
export const pinia = createPinia()
