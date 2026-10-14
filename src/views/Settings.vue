<template>
  <v-container class="settings-page">
    <header class="settings-header">
      <div>
        <h1 class="text-h4 font-weight-bold">Settings</h1>
        <p class="text-body-2 text-medium-emphasis mt-1">
          Changes apply to the globe instantly and are saved in this browser.
        </p>
      </div>
      <v-btn variant="tonal" prepend-icon="mdi-restore" @click="resetSettings">
        Restore defaults
      </v-btn>
    </header>

    <div class="settings-layout">
      <v-tabs
        v-model="section"
        :direction="mdAndUp ? 'vertical' : 'horizontal'"
        color="primary"
        class="settings-tabs"
        show-arrows
      >
        <v-tab v-for="item in SECTIONS" :key="item.value" :value="item.value" :prepend-icon="item.icon">
          {{ item.title }}
        </v-tab>
      </v-tabs>

      <v-window v-model="section" class="settings-content">
        <v-window-item v-for="item in SECTIONS" :key="item.value" :value="item.value">
          <v-card variant="flat" border class="settings-card">
            <h2 class="section-title">{{ item.heading }}</h2>
            <component :is="item.component" />
          </v-card>
        </v-window-item>
      </v-window>
    </div>
  </v-container>
</template>

<script setup>
import { ref } from 'vue'
import { useDisplay } from 'vuetify'
import AppearanceSettings from '@/components/settings/AppearanceSettings.vue'
import GlobeSettings from '@/components/settings/GlobeSettings.vue'
import OrbitSettings from '@/components/settings/OrbitSettings.vue'
import PerformanceSettings from '@/components/settings/PerformanceSettings.vue'
import DataSettings from '@/components/settings/DataSettings.vue'
import { useSettings } from '@/composables/useSettings'

const SECTIONS = [
  { value: 'appearance', title: 'Appearance', heading: 'Appearance', icon: 'mdi-palette-outline', component: AppearanceSettings },
  { value: 'globe', title: 'Globe', heading: 'Globe', icon: 'mdi-earth', component: GlobeSettings },
  { value: 'satellite', title: 'Satellite & orbit', heading: 'Satellite & orbit', icon: 'mdi-satellite-variant', component: OrbitSettings },
  { value: 'performance', title: 'Performance', heading: 'Time & performance', icon: 'mdi-speedometer', component: PerformanceSettings },
  { value: 'data', title: 'Data', heading: 'Satellite data', icon: 'mdi-database-outline', component: DataSettings }
]

const { resetSettings } = useSettings()
const { mdAndUp } = useDisplay()

const section = ref('appearance')
</script>

<style scoped>
.settings-page {
  max-width: 1000px;
  padding: 32px 24px;
}

.settings-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 24px;
}

.settings-layout {
  display: flex;
  align-items: flex-start;
  gap: 24px;
}

.settings-tabs {
  flex: 0 0 220px;
}

.settings-content {
  flex: 1 1 auto;
  min-width: 0;
}

.settings-card {
  padding: 8px 24px 16px;
  border-radius: 12px;
}

.section-title {
  font-size: 1.15rem;
  font-weight: 600;
  padding: 16px 0 8px;
}

@media (max-width: 959px) {
  .settings-layout {
    flex-direction: column;
    gap: 16px;
  }

  .settings-tabs {
    flex: none;
    width: 100%;
  }

  .settings-card {
    padding: 4px 16px 12px;
  }
}
</style>
