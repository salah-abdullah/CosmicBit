<template>
  <v-app>
    <!-- Sidebar navigation -->
    <v-navigation-drawer v-model="drawer" :rail="rail" permanent @click="rail = false">
      <!-- Brand: the mark when collapsed, mark and name when expanded -->
      <div class="brand" :class="{ 'is-rail': rail }">
        <router-link to="/home" class="brand-link" aria-label="CosmicBit home">
          <AppLogo :size="32" :with-name="!rail" />
        </router-link>
        <v-btn
          v-if="!rail"
          icon="mdi-chevron-left"
          variant="text"
          size="small"
          aria-label="Collapse sidebar"
          @click.stop="rail = true"
        />
      </div>

      <v-divider />

      <v-list density="compact" nav>
        <v-list-item
          v-for="item in navItems"
          :key="item.to"
          :prepend-icon="item.icon"
          :title="item.title"
          :to="item.to"
          link
          router
        />
      </v-list>
    </v-navigation-drawer>

    <!-- Header shown on every page -->
    <AppHeader />

    <v-main>
      <router-view />
    </v-main>
  </v-app>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useTheme } from 'vuetify'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppLogo from '@/components/layout/AppLogo.vue'
import { useSettings } from '@/composables/useSettings'

const drawer = ref(true)
const rail = ref(true)

const navItems = [
  { title: 'Home', to: '/home', icon: 'mdi-home' },
  { title: 'Mission control', to: '/mission', icon: 'mdi-radar' },
  { title: 'Globe', to: '/globe', icon: 'mdi-earth' },
  { title: 'Satellites', to: '/satellites', icon: 'mdi-satellite-variant' },
  { title: 'Settings', to: '/settings', icon: 'mdi-cog' }
]

const theme = useTheme()
const { settings } = useSettings()

// The saved theme is the source of truth; Vuetify's theme follows it.
watch(() => settings.theme, (name) => {
  theme.global.name.value = name
}, { immediate: true })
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
