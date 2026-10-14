<template>
  <v-container class="home">
    <v-alert v-if="notice" type="warning" variant="tonal" class="mb-4" closable>
      {{ notice }}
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
        <PanelCard title="Orbit classes" subtitle="From each satellite's period and eccentricity">
          <v-skeleton-loader v-if="isLoading" type="image" />
          <OrbitDonut v-else-if="stats" :counts="stats.classCounts" />
        </PanelCard>
      </v-col>

      <v-col cols="12" md="6" lg="4">
        <PanelCard title="Launches by year" subtitle="Active satellites by launch year">
          <v-skeleton-loader v-if="isLoading" type="image" max-height="190" />
          <BarChart v-else-if="stats" :items="stats.launchesByYear" label="Satellites by launch year" />
        </PanelCard>
      </v-col>

      <v-col cols="12" md="6" lg="4">
        <PanelCard title="Altitude distribution" subtitle="Mean orbit altitude in km">
          <v-skeleton-loader v-if="isLoading" type="image" max-height="190" />
          <BarChart
            v-else-if="stats"
            :items="stats.altitudeBands"
            show-values
            label="Satellites by altitude band"
            color="linear-gradient(180deg, #81c784, #4fc3f7)"
          />
        </PanelCard>
      </v-col>

      <v-col cols="12" md="6">
        <PanelCard title="Largest constellations" subtitle="Select one to filter the satellite list">
          <v-skeleton-loader v-if="isLoading" type="list-item@4" />
          <ConstellationList v-else-if="stats" :groups="stats.topConstellations" @select="openConstellation" />
        </PanelCard>
      </v-col>

      <v-col cols="12" md="6">
        <PanelCard title="Data health" subtitle="How fresh and how broad the loaded data is">
          <v-skeleton-loader v-if="isLoading" type="list-item@4" />
          <FactList v-else-if="stats" :items="healthFacts" />
        </PanelCard>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import PanelCard from '@/components/common/PanelCard.vue'
import FactList from '@/components/common/FactList.vue'
import StatCard from '@/components/home/StatCard.vue'
import OrbitDonut from '@/components/home/OrbitDonut.vue'
import BarChart from '@/components/home/BarChart.vue'
import ConstellationList from '@/components/home/ConstellationList.vue'
import { SOURCE_LABELS } from '@/services/tle'
import { analyzeSatellites } from '@/services/stats'
import { useSatelliteCatalog } from '@/composables/useSatelliteCatalog'
import { useSettings } from '@/composables/useSettings'
import { DASH, formatAge, formatDistanceKm } from '@/utils/format'

const router = useRouter()
const { settings } = useSettings()
const { satellites, source, isLoading, errorMessage, warningMessage } = useSatelliteCatalog()

const notice = computed(() => errorMessage.value || warningMessage.value)
const sourceLabel = computed(() => SOURCE_LABELS[source.value] ?? 'Unknown source')
const stats = computed(() => (satellites.value.length ? analyzeSatellites(satellites.value) : null))

const statCards = computed(() => {
  const s = stats.value
  return [
    {
      icon: 'mdi-satellite-variant',
      label: 'Satellites tracked',
      value: s ? s.total.toLocaleString() : DASH,
      hint: `Source: ${sourceLabel.value}`,
      color: '#4fc3f7'
    },
    {
      icon: 'mdi-arrow-expand-vertical',
      label: 'Average altitude',
      value: formatDistanceKm(s?.averageAltitudeKm, settings.distanceUnit),
      hint: 'Mean of perigee and apogee',
      color: '#81c784'
    },
    {
      icon: 'mdi-arrow-up-bold-circle-outline',
      label: 'Highest apogee',
      value: formatDistanceKm(s?.highest?.apogeeKm, settings.distanceUnit),
      hint: s?.highest?.name,
      color: '#ffb74d'
    },
    {
      icon: 'mdi-timer-sand',
      label: 'Shortest orbit',
      value: s?.fastest ? `${s.fastest.periodMin.toFixed(1)} min` : DASH,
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
    { label: 'Median TLE age', value: formatAge(s.medianTleAgeDays) },
    { label: 'Older than 30 days', value: `${(s.staleShare * 100).toFixed(1)}%` },
    { label: 'Orbits analysed', value: `${s.analyzed.toLocaleString()} of ${s.total.toLocaleString()}` },
    { label: 'Oldest launch', value: s.oldestLaunchYear ?? DASH },
    { label: 'Newest launch', value: s.newestLaunchYear ?? DASH }
  ]
})

function openConstellation(name) {
  router.push({ path: '/satellites', query: { q: name } })
}
</script>

<style scoped>
.home {
  max-width: 1280px;
  padding: 20px 24px 40px;
}

@media (max-width: 599px) {
  .home { padding: 16px 16px 32px; }
}
</style>
