<template>
  <v-card>
    <v-layout>
      <!-- Sidebar Navigation Drawer -->
      <v-navigation-drawer
        v-model="drawer"
        :rail="rail"
        permanent
        @click="rail = false"
      >
        <!-- User Info -->
        <v-list-item
          prepend-avatar=""
          title="Salah Abdullah"
          nav
        >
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
              @change="toggleTheme"
            />
          </template>
        </v-list-item>
      </v-navigation-drawer>

      <!-- Main Content -->
      <v-main style="height: 100%">
        <router-view />
      </v-main>
    </v-layout>
  </v-card>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useTheme } from 'vuetify'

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
const isDark = computed({
  get: () => theme.global.name.value === 'dark',
  set: (val) => (theme.global.name.value = val ? 'dark' : 'light')
})

function toggleTheme() {
  // Automatically handled by computed
}
</script>
