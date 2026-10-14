<template>
  <v-app>
    <!-- Sidebar navigation -->
    <v-navigation-drawer v-model="drawer" :rail="rail" permanent @click="rail = false">
      <v-list-item title="CosmicBit" prepend-icon="mdi-orbit" nav>
        <template #append>
          <v-btn icon="mdi-chevron-left" variant="text" aria-label="Collapse sidebar" @click.stop="rail = !rail" />
        </template>
      </v-list-item>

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
