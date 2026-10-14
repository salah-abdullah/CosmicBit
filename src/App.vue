<template>
  <v-layout>
      <!-- Sidebar Navigation Drawer -->
      <v-navigation-drawer
        v-model="drawer"
        :rail="rail"
        permanent
        @click="rail = false"
      >
        <!-- User Info -->
        <v-list-item title="CosmicBit" prepend-icon="mdi-orbit" nav>
          <template v-slot:append>
            <v-btn
              icon="mdi-chevron-left"
              variant="text"
              @click.stop="rail = !rail"
            ></v-btn>
          </template>
        </v-list-item>

        <v-divider></v-divider>

        <!-- Navigation List -->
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

        <v-divider class="mt-2 mb-2" />

        <!-- Theme Switcher -->
        <v-list-item>
          <template v-slot:prepend>
            <v-icon>{{ isDark ? 'mdi-white-balance-sunny' : 'mdi-weather-night' }}</v-icon>
          </template>
          <v-list-item-title>
            {{ isDark ? 'Light Mode' : 'Dark Mode' }}
          </v-list-item-title>
          <template v-slot:append>
            <v-switch
              v-model="isDark"
              inset
              hide-details
            />
          </template>
        </v-list-item>
      </v-navigation-drawer>

      <!-- Main Content -->
      <v-main style="height: 100%">
        <router-view />
      </v-main>
    </v-layout>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useTheme } from 'vuetify'
import { useSettings } from '@/composables/useSettings'

const drawer = ref(true)
const rail = ref(true)

const navItems = [
  { title: 'Home', to: '/home', icon: 'mdi-home' },
  { title: 'Globe', to: '/globe', icon: 'mdi-earth' },
  { title: 'Satellites', to: '/satellites', icon: 'mdi-satellite-variant' },
  { title: 'Settings', to: '/settings', icon: 'mdi-cog' }
]

// Theme handling
const theme = useTheme()
const { settings } = useSettings()

// The saved theme is the source of truth; Vuetify's theme follows it.
watch(() => settings.theme, (name) => {
  theme.global.name.value = name
}, { immediate: true })

const isDark = computed({
  get: () => settings.theme === 'dark',
  set: (val) => {
    settings.theme = val ? 'dark' : 'light'
  }
})
</script>
