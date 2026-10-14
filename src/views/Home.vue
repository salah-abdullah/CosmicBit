<template>
  <v-container class="home">
    <v-alert v-if="errorMessage" type="warning" variant="tonal" class="mb-4" closable>
      {{ errorMessage }}
    </v-alert>

    <!-- Key numbers -->
    <v-row class="mb-1" dense>
      <v-col v-for="card in statCards" :key="card.label" cols="12" sm="6" lg="3">
        <StatCard v-bind="card" :loading="isLoading" />
      </v-col>
    </v-row>

    <!-- Catalog analytics -->
    <v-row dense>
      <v-col cols="12" md="6" lg="4">
        <v-card variant="flat" border rounded="xl" class="panel">
          <h2 class="panel-title">Orbit classes</h2>
          <p class="panel-sub">From each satellite's period and eccentricity</p>
          <v-skeleton-loader v-if="isLoading" type="image" />
          <OrbitDonut v-else-if="stats" :counts="stats.classCounts" />
        </v-card>
      </v-col>

      <v-col cols="12" md="6" lg="4">
        <v-card variant="flat" border rounded="xl" class="panel">
          <h2 class="panel-title">Launches by year</h2>
          <p class="panel-sub">Active satellites by launch year</p>
          <v-skeleton-loader v-if="isLoading" type="image" max-height="190" />
          <BarChart v-else-if="stats" :items="stats.launchesByYear" label="Satellites by launch year" />
        </v-card>
      </v-col>

      <v-col cols="12" md="6" lg="4">
        <v-card variant="flat" border rounded="xl" class="panel">
          <h2 class="panel-title">Altitude distribution</h2>
          <p class="panel-sub">Mean orbit altitude in km</p>
          <v-skeleton-loader v-if="isLoading" type="image" max-height="190" />
          <BarChart
            v-else-if="stats"
            :items="stats.altitudeBands"
            show-values
            label="Satellites by altitude band"
            color="linear-gradient(180deg, #81c784, #4fc3f7)"
          />
        </v-card>
      </v-col>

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

      <v-col cols="12" md="6">
        <v-card variant="flat" border rounded="xl" class="panel">
          <h2 class="panel-title">Data health</h2>
          <p class="panel-sub">How fresh and how broad the loaded data is</p>
          <v-skeleton-loader v-if="isLoading" type="list-item@4" />
          <dl v-else-if="stats" class="facts">
            <div v-for="fact in healthFacts" :key="fact.label" class="fact">
              <dt>{{ fact.label }}</dt>
              <dd>{{ fact.value }}</dd>
            </div>
          </dl>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ref, shallowRef, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import StatCard from '@/components/home/StatCard.vue'
import OrbitDonut from '@/components/home/OrbitDonut.vue'
import BarChart from '@/components/home/BarChart.vue'
import { loadSatellites, SOURCE_LABELS } from '@/services/tle'
import { analyzeSatellites } from '@/services/stats'
import { useSettings } from '@/composables/useSettings'
import { formatDistance } from '@/utils/format'

const METERS_PER_KM = 1000

const router = useRouter()
const { settings } = useSettings()

const satellites = shallowRef([])
const isLoading = ref(true)
const source = ref('')
const errorMessage = ref('')

const sourceLabel = computed(() => SOURCE_LABELS[source.value] ?? 'Unknown source')
const stats = computed(() => (satellites.value.length ? analyzeSatellites(satellites.value) : null))

function ageLabel(days) {
  if (days === null || days === undefined) return '—'
  return days < 1 ? `${Math.round(days * 24)} h` : `${Math.round(days)} d`
}

const statCards = computed(() => {
  const s = stats.value
  return [
    {
      icon: 'mdi-satellite-variant',
      label: 'Satellites tracked',
      value: s ? s.total.toLocaleString() : '—',
      hint: `Source: ${sourceLabel.value}`,
      color: '#4fc3f7'
    },
    {
      icon: 'mdi-arrow-expand-vertical',
      label: 'Average altitude',
      value: s ? formatDistance(s.averageAltitudeKm * METERS_PER_KM, settings.distanceUnit) : '—',
      hint: 'Mean of perigee and apogee',
      color: '#81c784'
    },
    {
      icon: 'mdi-arrow-up-bold-circle-outline',
      label: 'Highest apogee',
      value: s?.highest ? formatDistance(s.highest.apogeeKm * METERS_PER_KM, settings.distanceUnit) : '—',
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

const healthFacts = computed(() => {
  const s = stats.value
  if (!s) return []
  return [
    { label: 'Data source', value: sourceLabel.value },
    { label: 'Median TLE age', value: ageLabel(s.medianTleAgeDays) },
    { label: 'Older than 30 days', value: `${(s.staleShare * 100).toFixed(1)}%` },
    { label: 'Orbits analysed', value: `${s.analyzed.toLocaleString()} of ${s.total.toLocaleString()}` },
    { label: 'Oldest launch', value: s.oldestLaunchYear ?? '—' },
    { label: 'Newest launch', value: s.newestLaunchYear ?? '—' }
  ]
})

const maxConstellationSize = computed(() => stats.value?.topConstellations[0]?.count ?? 1)

function barWidth(count) {
  return `${(count / maxConstellationSize.value) * 100}%`
}

function openConstellation(name) {
  router.push({ path: '/satellites', query: { q: name } })
}

onMounted(async () => {
  try {
    const result = await loadSatellites()
    satellites.value = result.satellites
    source.value = result.source
    if (result.usedFallback) {
      errorMessage.value = 'Your selected data source is unavailable, so these numbers come from a backup source with fewer satellites. You can change the source in Settings → Data.'
    }
  } catch (error) {
    console.error(error)
    errorMessage.value = 'Unable to load satellite data at this time. Please try again later.'
  } finally {
    isLoading.value = false
  }
})
</script>

<style scoped>
.home {
  max-width: 1280px;
  padding: 20px 24px 40px;
}

.panel {
  padding: 16px 20px 20px;
  height: 100%;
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
  margin-bottom: 12px;
}

/* Constellations */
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
  padding: 5px 10px;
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

/* Data health */
.facts {
  display: grid;
  margin: 0;
}

.fact {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 0;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.fact:last-child {
  border-bottom: none;
}

.fact dt {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.fact dd {
  margin: 0;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

@media (max-width: 599px) {
  .home { padding: 16px 16px 32px; }
  .bar-row { grid-template-columns: 90px 1fr 48px; }
}
</style>
