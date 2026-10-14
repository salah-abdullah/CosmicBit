<template>
  <v-container class="home">
    <!-- Hero -->
    <header class="hero">
      <div>
        <div class="eyebrow">
          <v-icon icon="mdi-orbit" size="small" /> Mission control
        </div>
        <h1 class="hero-title">CosmicBit</h1>
        <p class="hero-subtitle">
          Live satellite tracking and orbit analytics, computed in your browser from public TLE data.
        </p>
        <div class="hero-actions">
          <v-btn to="/globe" color="primary" size="large" prepend-icon="mdi-earth" rounded="lg">
            Open 3D globe
          </v-btn>
          <v-btn to="/satellites" variant="tonal" size="large" prepend-icon="mdi-satellite-variant" rounded="lg">
            Browse satellites
          </v-btn>
        </div>
      </div>
      <div class="clock">
        <div class="clock-time">{{ utcTime }}</div>
        <div class="clock-caption">{{ utcDate }} · UTC</div>
      </div>
    </header>

    <v-alert v-if="errorMessage" type="warning" variant="tonal" class="mb-6" closable>
      {{ errorMessage }}
    </v-alert>

    <!-- Key numbers -->
    <v-row class="mb-2">
      <v-col v-for="card in statCards" :key="card.label" cols="12" sm="6" lg="3">
        <StatCard v-bind="card" :loading="isLoading" />
      </v-col>
    </v-row>

    <v-row>
      <!-- Live ISS -->
      <v-col cols="12" lg="7">
        <v-card variant="flat" border rounded="xl" class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">
                <span class="live-dot" /> {{ iss ? iss.name : 'International Space Station' }}
              </h2>
              <p class="panel-sub">Live position, updated every second · ground track ±45 min</p>
            </div>
            <v-btn
              :to="{ path: '/globe', query: { sat: ISS_ID } }"
              variant="tonal"
              size="small"
              append-icon="mdi-arrow-right"
              :disabled="!iss"
            >
              Track in 3D
            </v-btn>
          </div>

          <v-skeleton-loader v-if="isLoading" type="image" />
          <template v-else-if="iss">
            <GroundTrackMap :track="track" :position="live" :label="iss.name" />
            <div class="telemetry">
              <div v-for="item in issTelemetry" :key="item.label" class="telemetry-item">
                <div class="telemetry-label">{{ item.label }}</div>
                <div class="telemetry-value">{{ item.value }}</div>
              </div>
            </div>
          </template>
          <p v-else class="text-medium-emphasis">
            The ISS is not in the loaded data set.
          </p>
        </v-card>
      </v-col>

      <!-- Orbit classes -->
      <v-col cols="12" lg="5">
        <v-card variant="flat" border rounded="xl" class="panel">
          <h2 class="panel-title">Orbit classes</h2>
          <p class="panel-sub">Classified from each satellite's orbital period and eccentricity</p>
          <v-skeleton-loader v-if="isLoading" type="image" />
          <OrbitDonut v-else-if="stats" :counts="stats.classCounts" />
        </v-card>
      </v-col>

      <!-- Constellations -->
      <v-col cols="12" md="6">
        <v-card variant="flat" border rounded="xl" class="panel">
          <h2 class="panel-title">Largest constellations</h2>
          <p class="panel-sub">Select one to filter the satellite list</p>
          <v-skeleton-loader v-if="isLoading" type="list-item@4" />
          <ul v-else-if="stats" class="bars">
            <li v-for="group in stats.topConstellations" :key="group.name">
              <button type="button" class="bar-row" @click="openConstellation(group.name)">
                <span class="bar-name">{{ group.name }}</span>
                <span class="bar-track">
                  <span class="bar-fill" :style="{ width: barWidth(group.count) }" />
                </span>
                <span class="bar-count">{{ group.count.toLocaleString() }}</span>
              </button>
            </li>
          </ul>
        </v-card>
      </v-col>

      <!-- Featured -->
      <v-col cols="12" md="6">
        <v-card variant="flat" border rounded="xl" class="panel">
          <h2 class="panel-title">Featured satellites</h2>
          <p class="panel-sub">Famous spacecraft, open one on the globe</p>
          <v-skeleton-loader v-if="isLoading" type="list-item-two-line@3" />
          <v-list v-else-if="featured.length" class="featured" bg-color="transparent">
            <v-list-item
              v-for="item in featured"
              :key="item.id"
              :to="{ path: '/globe', query: { sat: item.id } }"
              rounded="lg"
              :title="item.name"
              :subtitle="item.subtitle"
              :prepend-icon="item.icon"
            >
              <template #append>
                <v-chip size="small" variant="tonal" label>{{ item.orbitClass }}</v-chip>
              </template>
            </v-list-item>
          </v-list>
          <p v-else class="text-medium-emphasis">None of the featured satellites are in the loaded data set.</p>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ref, shallowRef, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import StatCard from '@/components/home/StatCard.vue'
import GroundTrackMap from '@/components/home/GroundTrackMap.vue'
import OrbitDonut from '@/components/home/OrbitDonut.vue'
import { loadSatellites } from '@/services/tle'
import { analyzeSatellites, classifyOrbit, orbitElements } from '@/services/stats'
import { useLiveSatellite } from '@/composables/useLiveSatellite'
import { useSettings } from '@/composables/useSettings'
import { formatDistance, formatLatitude, formatLongitude } from '@/utils/format'

const ISS_ID = '25544'
const FEATURED = [
  { id: ISS_ID, icon: 'mdi-space-station' },
  { id: '20580', icon: 'mdi-telescope' },
  { id: '48274', icon: 'mdi-rocket-launch-outline' },
  { id: '33591', icon: 'mdi-weather-cloudy' }
]
const CLOCK_INTERVAL_MS = 1000

const router = useRouter()
const { settings } = useSettings()

const satellites = shallowRef([])
const isLoading = ref(true)
const errorMessage = ref('')

const stats = computed(() => (satellites.value.length ? analyzeSatellites(satellites.value) : null))
const iss = computed(() => satellites.value.find(sat => sat.id === ISS_ID))
const { live, track } = useLiveSatellite(() => iss.value)

const statCards = computed(() => {
  const s = stats.value
  return [
    {
      icon: 'mdi-satellite-variant',
      label: 'Satellites tracked',
      value: s ? s.total.toLocaleString() : '—',
      hint: 'From the CelesTrak catalog',
      color: '#4fc3f7'
    },
    {
      icon: 'mdi-arrow-expand-vertical',
      label: 'Average altitude',
      value: s ? formatDistance(s.averageAltitudeKm * 1000, settings.distanceUnit) : '—',
      hint: 'Mean of perigee and apogee',
      color: '#81c784'
    },
    {
      icon: 'mdi-arrow-up-bold-circle-outline',
      label: 'Highest apogee',
      value: s?.highest ? formatDistance(s.highest.apogeeKm * 1000, settings.distanceUnit) : '—',
      hint: s?.highest?.name,
      color: '#ffb74d'
    },
    {
      icon: 'mdi-timer-sand',
      label: 'Shortest orbit',
      value: s?.fastest ? `${s.fastest.periodMin.toFixed(1)} min` : '—',
      hint: s?.fastest?.name,
      color: '#ba68c8'
    }
  ]
})

const issTelemetry = computed(() => {
  const elements = iss.value ? orbitElements(iss.value.tleLine2) : null
  const position = live.value
  return [
    { label: 'Latitude', value: position ? formatLatitude(position.lat, settings.coordinateFormat) : '—' },
    { label: 'Longitude', value: position ? formatLongitude(position.lon, settings.coordinateFormat) : '—' },
    { label: 'Altitude', value: position ? formatDistance(position.altKm * 1000, settings.distanceUnit) : '—' },
    { label: 'Velocity', value: position ? `${(position.speedKmS * 3600).toLocaleString(undefined, { maximumFractionDigits: 0 })} km/h` : '—' },
    { label: 'Orbit period', value: elements ? `${elements.periodMin.toFixed(1)} min` : '—' },
    { label: 'Inclination', value: elements ? `${elements.inclination.toFixed(1)}°` : '—' }
  ]
})

const featured = computed(() =>
  FEATURED.flatMap(({ id, icon }) => {
    const sat = satellites.value.find(item => item.id === id)
    const elements = sat ? orbitElements(sat.tleLine2) : null
    if (!sat || !elements) return []
    return [{
      id,
      icon,
      name: sat.name,
      orbitClass: classifyOrbit(elements),
      subtitle: `${formatDistance(((elements.perigeeKm + elements.apogeeKm) / 2) * 1000, settings.distanceUnit)} · ${elements.periodMin.toFixed(0)} min orbit`
    }]
  })
)

const maxConstellationSize = computed(() => stats.value?.topConstellations[0]?.count ?? 1)

function barWidth(count) {
  return `${(count / maxConstellationSize.value) * 100}%`
}

function openConstellation(name) {
  router.push({ path: '/satellites', query: { q: name } })
}

// UTC clock
const now = ref(new Date())
let clockTimer = null
const utcTime = computed(() => now.value.toISOString().slice(11, 19))
const utcDate = computed(() =>
  now.value.toLocaleDateString(undefined, {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
  })
)

onMounted(async () => {
  clockTimer = setInterval(() => { now.value = new Date() }, CLOCK_INTERVAL_MS)

  try {
    const result = await loadSatellites()
    satellites.value = result.satellites
    if (result.usedFallback) {
      errorMessage.value = 'The full catalog is unavailable right now, so these numbers cover a smaller set of popular satellites.'
    }
  } catch (error) {
    console.error(error)
    errorMessage.value = 'Unable to load satellite data at this time. Please try again later.'
  } finally {
    isLoading.value = false
  }
})

onBeforeUnmount(() => clearInterval(clockTimer))
</script>

<style scoped>
.home {
  max-width: 1280px;
  padding: 32px 24px 48px;
}

.hero {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
  flex-wrap: wrap;
  margin-bottom: 32px;
  padding: 32px;
  border-radius: 24px;
  border: 1px solid rgba(var(--v-border-color), 0.18);
  background:
    radial-gradient(circle at 85% 20%, rgba(79, 195, 247, 0.22), transparent 45%),
    radial-gradient(circle at 10% 90%, rgba(186, 104, 200, 0.18), transparent 45%),
    rgb(var(--v-theme-surface));
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: rgb(var(--v-theme-primary));
}

.hero-title {
  font-size: clamp(2.2rem, 5vw, 3.4rem);
  font-weight: 800;
  line-height: 1.1;
  margin: 8px 0;
}

.hero-subtitle {
  max-width: 520px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  margin-bottom: 20px;
}

.hero-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.clock {
  text-align: right;
}

.clock-time {
  font-size: 2.4rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
}

.clock-caption {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.panel {
  padding: 20px 24px 24px;
  height: 100%;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1.1rem;
  font-weight: 600;
}

.panel-sub {
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  margin-bottom: 16px;
}

.panel-head .panel-sub {
  margin-bottom: 0;
}

.live-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #00e676;
  box-shadow: 0 0 0 0 rgba(0, 230, 118, 0.6);
  animation: live 2s infinite;
}

@keyframes live {
  70% { box-shadow: 0 0 0 10px rgba(0, 230, 118, 0); }
  100% { box-shadow: 0 0 0 0 rgba(0, 230, 118, 0); }
}

.telemetry {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 12px;
  margin-top: 16px;
}

.telemetry-item {
  padding: 10px 14px;
  border-radius: 12px;
  background: rgba(var(--v-theme-on-surface), 0.05);
}

.telemetry-label {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.telemetry-value {
  font-size: 1.05rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.bars {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 6px;
}

.bar-row {
  display: grid;
  grid-template-columns: 110px 1fr 56px;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 8px 10px;
  border-radius: 10px;
  text-align: left;
  color: inherit;
  cursor: pointer;
  transition: background 0.15s;
}

.bar-row:hover,
.bar-row:focus-visible {
  background: rgba(var(--v-theme-on-surface), 0.06);
}

.bar-name {
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bar-track {
  height: 8px;
  border-radius: 4px;
  background: rgba(var(--v-theme-on-surface), 0.08);
  overflow: hidden;
}

.bar-fill {
  display: block;
  height: 100%;
  border-radius: 4px;
  background: linear-gradient(90deg, #4fc3f7, #ba68c8);
  transition: width 0.6s ease;
}

.bar-count {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.featured {
  padding: 0;
}

@media (max-width: 599px) {
  .home { padding: 16px 16px 32px; }
  .hero { padding: 24px 20px; }
  .clock { text-align: left; }
  .bar-row { grid-template-columns: 90px 1fr 48px; }
}
</style>
