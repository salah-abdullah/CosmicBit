<template>
  <v-app>
    <!-- Sidebar navigation -->
    <v-navigation-drawer v-model="drawer" :rail="rail" permanent @click="rail = false">
      <!-- Brand: the mark when collapsed, mark and name when expanded -->
      <div class="brand" :class="{ 'is-rail': rail }">
        <router-link to="/home" class="brand-link" :aria-label="t('app.home')">
          <AppLogo :size="32" :with-name="!rail" />
        </router-link>
        <v-btn
          v-if="!rail"
          :icon="vuetifyLocale.isRtl.value ? 'mdi-chevron-right' : 'mdi-chevron-left'"
          variant="text"
          size="small"
          :aria-label="t('nav.collapse')"
          @click.stop="rail = true"
        />
      </div>

      <v-divider />

      <v-list density="compact" nav>
        <v-list-item
          v-for="item in navItems"
          :key="item.to"
          :prepend-icon="item.icon"
          :title="t(item.titleKey)"
          :to="item.to"
          link
          router
          @mouseenter="prefetchRoute(item.to)"
          @focus="prefetchRoute(item.to)"
        />
      </v-list>
    </v-navigation-drawer>

    <!-- Header shown on every page -->
    <AppHeader />

    <v-main>
      <router-view />
    </v-main>

    <!-- Friendly message for errors that nothing else caught; details are in the console -->
    <v-snackbar
      :model-value="hasUnexpectedError"
      color="error"
      :timeout="8000"
      multi-line
      @update:model-value="value => !value && dismissUnexpectedError()"
    >
      {{ t('app.unexpectedError') }}
      <template #actions>
        <v-btn variant="text" @click="dismissUnexpectedError()">{{ t('app.dismiss') }}</v-btn>
      </template>
    </v-snackbar>
  </v-app>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useLocale, useTheme } from 'vuetify'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppLogo from '@/components/layout/AppLogo.vue'
import { useSettings } from '@/composables/useSettings'
import { useAppError } from '@/composables/useAppError'
import { numberLocale } from '@/utils/format'
import { isRtl } from '@/i18n/locales'
import { loadLocale } from '@/i18n'

const APP_NAME = 'CosmicBit'

const drawer = ref(true)
const rail = ref(true)

const navItems = [
  { titleKey: 'nav.home', to: '/home', icon: 'mdi-home' },
  { titleKey: 'nav.mission', to: '/mission', icon: 'mdi-radar' },
  { titleKey: 'nav.globe', to: '/globe', icon: 'mdi-earth' },
  { titleKey: 'nav.satellites', to: '/satellites', icon: 'mdi-satellite-variant' },
  { titleKey: 'nav.settings', to: '/settings', icon: 'mdi-cog' }
]

const route = useRoute()
const router = useRouter()

// Start loading a page's chunk (the globe pulls in three.js) when its link is hovered or focused
function prefetchRoute(to: string) {
  for (const record of router.resolve(to).matched) {
    const component = record.components?.default
    if (typeof component === 'function' && !('__vccOpts' in component)) {
      void (component as () => Promise<unknown>)().catch(error => console.warn('Prefetch failed', error))
    }
  }
}
const theme = useTheme()
const vuetifyLocale = useLocale()
const { t, locale } = useI18n()
const { settings } = useSettings()
const { hasUnexpectedError, dismissUnexpectedError } = useAppError()

// The saved theme is the source of truth; Vuetify's theme follows it.
watch(
  () => settings.theme,
  name => {
    theme.global.name.value = name
  },
  { immediate: true }
)

// Same for the language: app text, Vuetify's own text, numbers and the page's lang attribute
watch(
  () => settings.locale,
  async code => {
    await loadLocale(code)
    // The language may have been switched again while the chunk was loading
    if (settings.locale !== code) return
    locale.value = code
    vuetifyLocale.current.value = code
    numberLocale.value = code
    document.documentElement.lang = code
    document.documentElement.dir = isRtl(code) ? 'rtl' : 'ltr'
  },
  { immediate: true }
)

// Browser tab shows the current page, e.g. "Globe · CosmicBit"
watch(
  [() => route.meta.titleKey, locale],
  ([titleKey]) => {
    document.title = titleKey ? `${t(titleKey)} · ${APP_NAME}` : APP_NAME
  },
  { immediate: true }
)
</script>

<style scoped>
/* Same height as the app header so the two line up */
.brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 64px;
  padding: 0 8px 0 14px;
}

.brand.is-rail {
  justify-content: center;
  padding: 0;
}

.brand-link {
  color: inherit;
  text-decoration: none;
  min-width: 0;
}
</style>
