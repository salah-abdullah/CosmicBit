<template>
  <v-container class="settings-page">
    <header class="settings-header">
      <div>
        <h1 class="text-h4 font-weight-bold">Settings</h1>
        <p class="text-body-2 text-medium-emphasis mt-1">
          Changes apply to the globe instantly and are saved in this browser.
        </p>
      </div>
      <v-btn
        variant="tonal"
        prepend-icon="mdi-restore"
        @click="resetSettings"
      >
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
        <v-tab
          v-for="item in sections"
          :key="item.value"
          :value="item.value"
          :prepend-icon="item.icon"
        >
          {{ item.title }}
        </v-tab>
      </v-tabs>

      <v-window v-model="section" class="settings-content">
        <!-- Appearance -->
        <v-window-item value="appearance">
          <v-card variant="flat" border class="settings-card">
            <h2 class="section-title">Appearance</h2>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Dark mode</div>
                <div class="setting-desc">Use the dark theme across the app.</div>
              </div>
              <v-switch v-model="isDark" color="primary" hide-details density="compact" />
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Distance units</div>
                <div class="setting-desc">Used for satellite altitude.</div>
              </div>
              <v-btn-toggle
                v-model="settings.distanceUnit"
                mandatory
                divided
                density="compact"
                color="primary"
              >
                <v-btn value="km">km</v-btn>
                <v-btn value="miles">miles</v-btn>
              </v-btn-toggle>
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Coordinate format</div>
                <div class="setting-desc">Decimal (12.34°) or degrees-minutes-seconds.</div>
              </div>
              <v-btn-toggle
                v-model="settings.coordinateFormat"
                mandatory
                divided
                density="compact"
                color="primary"
              >
                <v-btn value="Decimal">Decimal</v-btn>
                <v-btn value="DMS">DMS</v-btn>
              </v-btn-toggle>
            </div>
          </v-card>
        </v-window-item>

        <!-- Globe -->
        <v-window-item value="globe">
          <v-card variant="flat" border class="settings-card">
            <h2 class="section-title">Globe</h2>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">View mode</div>
                <div class="setting-desc">Show Earth as a globe or a flat map.</div>
              </div>
              <v-select
                v-model="settings.sceneMode"
                :items="sceneModeOptions"
                class="setting-control"
                density="compact"
                variant="outlined"
                hide-details
              />
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Base map</div>
                <div class="setting-desc">Imagery drawn on the Earth's surface.</div>
              </div>
              <v-select
                v-model="settings.baseMap"
                :items="baseMapOptions"
                class="setting-control"
                density="compact"
                variant="outlined"
                hide-details
              />
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Map brightness</div>
                <div class="setting-desc">Dim or brighten the base map.</div>
              </div>
              <v-slider
                v-model="settings.imageryBrightness"
                class="setting-control"
                :min="0.3"
                :max="2"
                :step="0.1"
                thumb-label
                hide-details
                color="primary"
              />
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Atmosphere</div>
                <div class="setting-desc">Glow around the Earth's edge.</div>
              </div>
              <v-switch v-model="settings.showAtmosphere" color="primary" hide-details density="compact" />
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Day / night lighting</div>
                <div class="setting-desc">Shade the night side. Uses more GPU.</div>
              </div>
              <v-switch v-model="settings.enableLighting" color="primary" hide-details density="compact" />
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Grid lines</div>
                <div class="setting-desc">Overlay latitude and longitude lines.</div>
              </div>
              <v-switch v-model="settings.showGrid" color="primary" hide-details density="compact" />
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Stars</div>
                <div class="setting-desc">Show the star background.</div>
              </div>
              <v-switch v-model="settings.showStars" color="primary" hide-details density="compact" />
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Sun and moon</div>
                <div class="setting-desc">Show them in space around the globe.</div>
              </div>
              <v-switch v-model="settings.showSunMoon" color="primary" hide-details density="compact" />
            </div>
          </v-card>
        </v-window-item>

        <!-- Satellite & orbit -->
        <v-window-item value="satellite">
          <v-card variant="flat" border class="settings-card">
            <h2 class="section-title">Satellite &amp; orbit</h2>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Orbit line</div>
                <div class="setting-desc">Draw the predicted path of the satellite.</div>
              </div>
              <v-switch v-model="settings.showOrbits" color="primary" hide-details density="compact" />
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Orbit color</div>
                <div class="setting-desc">Color of the orbit line.</div>
              </div>
              <div class="color-options">
                <button
                  v-for="color in orbitColorOptions"
                  :key="color.name"
                  type="button"
                  class="color-swatch"
                  :class="{ selected: settings.orbitColor === color.name }"
                  :style="{ backgroundColor: color.hex }"
                  :title="color.name"
                  :aria-label="color.name"
                  :aria-pressed="settings.orbitColor === color.name"
                  @click="settings.orbitColor = color.name"
                />
              </div>
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Orbit line width</div>
                <div class="setting-desc">Thickness in pixels.</div>
              </div>
              <v-slider
                v-model="settings.orbitWidth"
                class="setting-control"
                :min="1"
                :max="8"
                :step="1"
                thumb-label
                hide-details
                color="primary"
              />
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Orbit style</div>
                <div class="setting-desc">
                  Past, current &amp; next shows the previous orbit (grey), the current one
                  (orbit color) and the next one (green). Closed orbit shows a single loop as seen from space.
                </div>
              </div>
              <v-btn-toggle
                v-model="settings.orbitStyle"
                mandatory
                divided
                density="compact"
                color="primary"
              >
                <v-btn value="passes">Past, current &amp; next</v-btn>
                <v-btn value="ring">Closed orbit</v-btn>
              </v-btn-toggle>
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Satellite size</div>
                <div class="setting-desc">Size of the satellite dot.</div>
              </div>
              <v-slider
                v-model="settings.pointSize"
                class="setting-control"
                :min="6"
                :max="30"
                :step="1"
                thumb-label
                hide-details
                color="primary"
              />
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Satellite name</div>
                <div class="setting-desc">Show the name next to the satellite.</div>
              </div>
              <v-switch v-model="settings.showLabel" color="primary" hide-details density="compact" />
            </div>
          </v-card>
        </v-window-item>

        <!-- Performance -->
        <v-window-item value="performance">
          <v-card variant="flat" border class="settings-card">
            <h2 class="section-title">Time &amp; performance</h2>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Simulation speed</div>
                <div class="setting-desc">How fast time passes on the globe.</div>
              </div>
              <v-select
                v-model="settings.timeSpeed"
                :items="timeSpeedOptions"
                class="setting-control"
                density="compact"
                variant="outlined"
                hide-details
              />
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Render quality</div>
                <div class="setting-desc">Lower it if the globe feels slow.</div>
              </div>
              <v-btn-toggle
                v-model="settings.renderQuality"
                mandatory
                divided
                density="compact"
                color="primary"
              >
                <v-btn v-for="level in qualityOptions" :key="level" :value="level">
                  {{ level }}
                </v-btn>
              </v-btn-toggle>
            </div>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">FPS counter</div>
                <div class="setting-desc">Show frames per second on the globe.</div>
              </div>
              <v-switch v-model="settings.showFps" color="primary" hide-details density="compact" />
            </div>
          </v-card>
        </v-window-item>

        <!-- Data -->
        <v-window-item value="data">
          <v-card variant="flat" border class="settings-card">
            <h2 class="section-title">Satellite data</h2>

            <div class="setting-row">
              <div class="setting-text">
                <div class="setting-title">Data source</div>
                <div class="setting-desc">
                  Where satellite orbits (TLEs) are loaded from. If the chosen source is down,
                  the app falls back to the others. Reload the page after changing it.
                </div>
              </div>
              <v-select
                v-model="settings.dataSource"
                :items="dataSourceOptions"
                class="setting-control"
                density="compact"
                variant="outlined"
                hide-details
              />
            </div>
          </v-card>
        </v-window-item>
      </v-window>
    </div>
  </v-container>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useDisplay } from 'vuetify'
import { useSettings } from '@/composables/useSettings'

const { settings, resetSettings } = useSettings()
const { mdAndUp } = useDisplay()

const section = ref('appearance')

const sections = [
  { value: 'appearance', title: 'Appearance', icon: 'mdi-palette-outline' },
  { value: 'globe', title: 'Globe', icon: 'mdi-earth' },
  { value: 'satellite', title: 'Satellite & orbit', icon: 'mdi-satellite-variant' },
  { value: 'performance', title: 'Performance', icon: 'mdi-speedometer' },
  { value: 'data', title: 'Data', icon: 'mdi-database-outline' }
]

const dataSourceOptions = [
  { title: 'CelesTrak (full catalog)', value: 'celestrak' },
  { title: 'SatNOGS (open data)', value: 'satnogs' }
]

const isDark = computed({
  get: () => settings.theme === 'dark',
  set: (value) => {
    settings.theme = value ? 'dark' : 'light'
  }
})

const baseMapOptions = ['Satellite', 'Street', 'Dark', 'Light']
const sceneModeOptions = [
  { title: '3D globe', value: '3D' },
  { title: '2D map', value: '2D' },
  { title: 'Columbus view (2.5D)', value: 'Columbus' }
]
const orbitColorOptions = [
  { name: 'Yellow', hex: '#ffd600' },
  { name: 'Cyan', hex: '#00e5ff' },
  { name: 'Green', hex: '#00e676' },
  { name: 'Magenta', hex: '#e040fb' },
  { name: 'White', hex: '#ffffff' }
]
const timeSpeedOptions = [
  { title: 'Real time (1x)', value: 1 },
  { title: '10x', value: 10 },
  { title: '60x (1 min / sec)', value: 60 },
  { title: '300x', value: 300 },
  { title: '600x (10 min / sec)', value: 600 }
]
const qualityOptions = ['Low', 'Medium', 'High']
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

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 14px 0;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.setting-row:last-child {
  border-bottom: none;
}

.setting-text {
  min-width: 0;
}

.setting-title {
  font-weight: 500;
}

.setting-desc {
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.setting-control {
  flex: 0 0 240px;
  max-width: 240px;
}

.color-options {
  display: flex;
  gap: 10px;
}

.color-swatch {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid rgba(var(--v-border-color), var(--v-border-opacity));
  cursor: pointer;
  transition: transform 0.15s;
}

.color-swatch:hover {
  transform: scale(1.1);
}

.color-swatch.selected {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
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

  .setting-row {
    flex-wrap: wrap;
    gap: 8px 16px;
  }

  .setting-control {
    flex: 1 1 100%;
    max-width: none;
  }
}
</style>
