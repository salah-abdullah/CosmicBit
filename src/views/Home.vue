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
        <PanelCard :title="t('home.orbitClasses')" :subtitle="t('home.orbitClassesSub')">
          <v-skeleton-loader v-if="isLoading" type="image" />
          <OrbitDonut v-else-if="stats" :counts="stats.classCounts" />
        </PanelCard>
      </v-col>

      <v-col cols="12" md="6" lg="4">
        <PanelCard :title="t('home.launches')" :subtitle="t('home.launchesSub')">
          <v-skeleton-loader v-if="isLoading" type="image" max-height="190" />
          <BarChart v-else-if="stats" :items="stats.launchesByYear" :label="t('home.launchesAria')" />
        </PanelCard>
      </v-col>

      <v-col cols="12" md="6" lg="4">
        <PanelCard :title="t('home.altitude')" :subtitle="t('home.altitudeSub')">
          <v-skeleton-loader v-if="isLoading" type="image" max-height="190" />
          <BarChart
            v-else-if="stats"
            :items="stats.altitudeBands"
            show-values
            :label="t('home.altitudeAria')"
            :gradient="['#81c784', '#4fc3f7']"
          />
        </PanelCard>
      </v-col>

      <v-col cols="12" md="6">
        <PanelCard :title="t('home.constellations')" :subtitle="t('home.constellationsSub')">
          <v-skeleton-loader v-if="isLoading" type="list-item@4" />
          <ConstellationList
            v-else-if="stats"
            :groups="stats.topConstellations"
            @select="openConstellation"
          />
        </PanelCard>
      </v-col>

      <v-col cols="12" md="6">
        <PanelCard :title="t('home.health')" :subtitle="t('home.healthSub')">
          <v-skeleton-loader v-if="isLoading" type="list-item@4" />
          <FactList v-else-if="stats" :items="healthFacts" />
        </PanelCard>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PanelCard from '@/components/common/PanelCard.vue'
import FactList from '@/components/common/FactList.vue'
import StatCard from '@/components/home/StatCard.vue'
import OrbitDonut from '@/components/home/OrbitDonut.vue'
import BarChart from '@/components/home/BarChart.vue'
import ConstellationList from '@/components/home/ConstellationList.vue'
import { analyzeSatellites } from '@/services/stats'
import { useSatelliteCatalog } from '@/composables/useSatelliteCatalog'
import { useSettings } from '@/composables/useSettings'
import { DASH, formatAge, formatCount, formatDistanceKm, formatFixed } from '@/utils/format'

const router = useRouter()
const { t, te } = useI18n()
const { settings } = useSettings()
const { satellites, source, isLoading, errorKey, warningKey } = useSatelliteCatalog()

const notice = computed(() => {
  const key = errorKey.value || warningKey.value
  return key ? t(key) : ''
})
const sourceLabel = computed(() =>
  te(`sources.${source.value}`) ? t(`sources.${source.value}`) : t('sources.unknown')
)
const stats = computed(() => (satellites.value.length ? analyzeSatellites(satellites.value) : null))

const statCards = computed(() => {
  const s = stats.value
  return [
    {
      icon: 'mdi-satellite-variant',
      label: t('home.tracked'),
      value: s ? formatCount(s.total) : DASH,
      hint: t('home.source', { source: sourceLabel.value }),
      color: '#4fc3f7'
    },
    {
      icon: 'mdi-arrow-expand-vertical',
      label: t('home.averageAltitude'),
      value: formatDistanceKm(s?.averageAltitudeKm, settings.distanceUnit),
      hint: t('home.averageAltitudeHint'),
      color: '#81c784'
    },
    {
      icon: 'mdi-arrow-up-bold-circle-outline',
      label: t('home.highestApogee'),
      value: formatDistanceKm(s?.highest?.apogeeKm, settings.distanceUnit),
      hint: s?.highest?.name,
      color: '#ffb74d'
    },
    {
      icon: 'mdi-timer-sand',
      label: t('home.shortestOrbit'),
      value: formatFixed(s?.fastest?.periodMin, 1, ' min'),
      hint: s?.fastest?.name,
      color: '#ba68c8'
    }
  ]
})

const healthFacts = computed(() => {
  const s = stats.value
  if (!s) return []
  return [
    { label: t('home.dataSource'), value: sourceLabel.value },
    { label: t('home.medianAge'), value: formatAge(s.medianTleAgeDays) },
    { label: t('home.stale'), value: formatFixed(s.staleShare * 100, 1, ' %') },
    {
      label: t('home.analysed'),
      value: t('home.countOf', { count: formatCount(s.analyzed), total: formatCount(s.total) })
    },
    { label: t('home.oldestLaunch'), value: s.oldestLaunchYear ?? DASH },
    { label: t('home.newestLaunch'), value: s.newestLaunchYear ?? DASH }
  ]
})

function openConstellation(name: string) {
  router.push({ path: '/satellites', query: { q: name } })
}
</script>

<style scoped>
.home {
  max-width: 1280px;
  padding: 20px 24px 40px;
}

@media (max-width: 599px) {
  .home {
    padding: 16px 16px 32px;
  }
}
</style>
