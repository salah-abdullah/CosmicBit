<template>
  <SettingRow :title="t('settings.dataSource')" :description="t('settings.dataSourceDesc')">
    <v-select
      v-model="settings.dataSource"
      :items="dataSourceOptions"
      class="setting-control"
      density="compact"
      variant="outlined"
      hide-details
    />
  </SettingRow>

  <SettingRow :title="t('settings.dataCredits')">
    <template #description>
      {{ t('settings.dataCreditsDesc') }}
      <ul class="credits">
        <li v-for="credit in CREDITS" :key="credit.name">
          <a :href="credit.url" target="_blank" rel="noopener noreferrer">{{ credit.name }}</a>
          <template v-if="credit.license">
            ·
            <a :href="credit.license.url" target="_blank" rel="noopener noreferrer">{{
              credit.license.name
            }}</a>
          </template>
        </li>
      </ul>
    </template>
  </SettingRow>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import SettingRow from '@/components/settings/SettingRow.vue'
import { useSettings } from '@/composables/useSettings'

// Attribution for the data the app loads or ships. Names are proper nouns, so not translated.
// SatNOGS DB data is CC BY-SA 4.0, which requires naming the source and the license.
const CREDITS = [
  { name: 'CelesTrak', url: 'https://celestrak.org' },
  {
    name: 'SatNOGS DB (Libre Space Foundation)',
    url: 'https://db.satnogs.org',
    license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' }
  },
  { name: 'TLE API (Ivan Stanojević)', url: 'https://tle.ivanstanojevic.me' },
  { name: 'ARISS', url: 'https://www.ariss.org' },
  {
    name: 'NASA Earth Observatory: Blue Marble via GIBS (globe satellite map, public domain)',
    url: 'https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api'
  },
  {
    name: '© OpenStreetMap contributors (globe street map)',
    url: 'https://www.openstreetmap.org/copyright',
    license: { name: 'ODbL 1.0', url: 'https://opendatacommons.org/licenses/odbl/1-0/' }
  },
  { name: 'NASA Earth Observatory: Blue Marble (mission map)', url: 'https://earthobservatory.nasa.gov' }
]

const { t } = useI18n()
const { settings } = useSettings()

const dataSourceOptions = computed(() => [
  { title: t('sources.celestrakOption'), value: 'celestrak' },
  { title: t('sources.satnogsOption'), value: 'satnogs' }
])
</script>

<style scoped>
.credits {
  margin: 6px 0 0;
  padding-inline-start: 18px;
}

.credits a {
  color: rgb(var(--v-theme-primary));
}
</style>
