<template>
  <v-container class="detail">
    <v-btn to="/satellites" variant="text" prepend-icon="mdi-arrow-left" class="mb-2 px-1">
      Satellite catalog
    </v-btn>

    <div v-if="isLoading" class="state">
      <v-progress-circular indeterminate color="primary" />
      <p>Loading satellite…</p>
    </div>

    <v-alert v-else-if="errorMessage" type="error" variant="tonal">{{ errorMessage }}</v-alert>

    <div v-else-if="!sat" class="state">
      <v-icon icon="mdi-satellite-uplink" size="48" />
      <p>No satellite with NORAD ID {{ route.params.id }} is in the loaded data.</p>
      <v-btn to="/satellites" variant="tonal">Browse the catalog</v-btn>
    </div>

    <template v-else>
      <!-- Title and actions -->
      <header class="detail-header">
        <div class="title-block">
          <span class="badge" :style="badgeStyle">{{ orbitClass ?? '?' }}</span>
          <div class="min-w-0">
            <h1 class="detail-title">{{ sat.name }}</h1>
            <div class="detail-meta">
              NORAD {{ sat.id }}
              <template v-if="details.designator"> · {{ details.designator }}</template>
              <template v-if="orbitLabel"> · {{ orbitLabel }}</template>
            </div>
          </div>
        </div>
        <div class="actions">
          <v-btn
            :to="{ path: '/globe', query: { sat: sat.id } }"
            color="primary"
            variant="flat"
            prepend-icon="mdi-earth"
          >
            Track in 3D
          </v-btn>
          <v-btn
            variant="tonal"
            :prepend-icon="isWatched ? 'mdi-star' : 'mdi-star-outline'"
            :disabled="!isWatched && settings.watchlist.length >= MAX_WATCHED"
            @click="toggleWatch"
          >
            {{ isWatched ? 'Watching' : 'Watch' }}
          </v-btn>
          <v-btn variant="tonal" icon aria-label="Copy link to this page" @click="copy(pageUrl, 'Link')">
            <v-icon icon="mdi-link-variant" />
            <v-tooltip activator="parent" location="bottom">Copy link</v-tooltip>
          </v-btn>
        </div>
      </header>

      <v-row dense>
        <!-- Mini globe -->
        <v-col cols="12" lg="7">
          <v-card variant="flat" border rounded="xl" class="globe-card">
            <CesiumGlobe :selected-satellite="sat" />
          </v-card>
        </v-col>

        <!-- Live position -->
        <v-col cols="12" lg="5">
          <v-card variant="flat" border rounded="xl" class="panel">
            <h2 class="panel-title"><span class="live-dot" /> Live position</h2>
            <p class="panel-sub">Propagated in your browser every second</p>
            <div class="tiles">
              <div v-for="item in liveTiles" :key="item.label" class="tile">
                <div class="tile-label">{{ item.label }}</div>
                <div class="tile-value">{{ item.value }}</div>
              </div>
            </div>          </v-card>
        </v-col>

        <!-- Orbital elements -->
        <v-col cols="12" lg="7">
          <v-card variant="flat" border rounded="xl" class="panel">
            <h2 class="panel-title">Orbital elements</h2>
            <p class="panel-sub">Decoded from the two-line element set</p>
            <div class="element-groups">
              <section v-for="group in elementGroups" :key="group.title">
                <h3 class="group-title">{{ group.title }}</h3>
                <dl class="facts">
                  <div v-for="row in group.rows" :key="row.label" class="fact">
                    <dt>
                      {{ row.label }}
                      <v-tooltip v-if="row.hint" activator="parent" location="top" max-width="260">
                        {{ row.hint }}
                      </v-tooltip>
                    </dt>
                    <dd>{{ row.value }}</dd>
                  </div>
                </dl>
              </section>
            </div>
          </v-card>
        </v-col>

        <!-- Raw TLE -->
        <v-col cols="12" lg="5">
          <v-card variant="flat" border rounded="xl" class="panel">
            <div class="panel-head">
              <h2 class="panel-title">Two-line elements</h2>
              <v-btn size="small" variant="tonal" prepend-icon="mdi-content-copy" @click="copy(rawTle, 'TLE')">
                Copy
              </v-btn>
            </div>
            <pre class="tle" aria-label="Raw TLE">{{ rawTle }}</pre>
            <v-chip
              size="small"
              variant="tonal"
              :color="elements.isChecksumValid ? 'success' : 'warning'"
              :prepend-icon="elements.isChecksumValid ? 'mdi-check-circle-outline' : 'mdi-alert-outline'"
              class="mt-3"
            >
              {{ elements.isChecksumValid ? 'Checksums valid' : 'Checksum mismatch' }}
            </v-chip>
          </v-card>
        </v-col>
      </v-row>
    </template>

    <v-snackbar v-model="snackbar.show" :timeout="2000" location="bottom">{{ snackbar.text }}</v-snackbar>
  </v-container>
</template>

<script setup>
import { ref, shallowRef, computed, reactive, onMounted, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import { loadSatellites } from '@/services/tle'
import { ORBIT_CLASSES, classifyOrbit, orbitElements, tleDetails } from '@/services/stats'
import { parseTleElements } from '@/services/tleElements'
import { useLiveSatellite } from '@/composables/useLiveSatellite'
import { useSettings, MAX_WATCHED } from '@/composables/useSettings'
import { formatDistance, formatLatitude, formatLongitude } from '@/utils/format'

// Cesium is large; load it only once the page has a satellite to show
const CesiumGlobe = defineAsyncComponent(() => import('@/components/CesiumGlobe.vue'))

const METERS_PER_KM = 1000
const KM_S_TO_KM_H = 3600
const DASH = '—'

const route = useRoute()
const { settings } = useSettings()

const satellites = shallowRef([])
const isLoading = ref(true)
const errorMessage = ref('')
const snackbar = reactive({ show: false, text: '' })

const sat = computed(() => satellites.value.find(item => item.id === String(route.params.id)) ?? null)
const elements = computed(() => (sat.value ? parseTleElements(sat.value.tleLine1, sat.value.tleLine2) : null))
const details = computed(() => (sat.value ? tleDetails(sat.value.tleLine1) : null))
const orbitClass = computed(() => {
  const basic = sat.value ? orbitElements(sat.value.tleLine2) : null
  return basic ? classifyOrbit(basic) : null
})
const orbitInfo = computed(() => ORBIT_CLASSES.find(cls => cls.key === orbitClass.value))
const orbitLabel = computed(() => orbitInfo.value?.label ? `${orbitInfo.value.label} orbit` : '')
const badgeStyle = computed(() => {
  const color = orbitInfo.value?.color ?? '#9e9e9e'
  return { color, backgroundColor: `color-mix(in srgb, ${color} 16%, transparent)` }
})

const { live } = useLiveSatellite(() => sat.value)

const isWatched = computed(() => Boolean(sat.value) && settings.watchlist.includes(sat.value.id))

function toggleWatch() {
  const id = sat.value.id
  // Replace the array so the settings watcher saves it
  settings.watchlist = isWatched.value
    ? settings.watchlist.filter(item => item !== id)
    : [...settings.watchlist, id]
}

// Formatting helpers
const fixed = (value, digits, suffix = '') => (value === null ? DASH : `${value.toFixed(digits)}${suffix}`)
const km = value => (value === null ? DASH : formatDistance(value * METERS_PER_KM, settings.distanceUnit))
const scientific = value => (value === null ? DASH : value.toExponential(4))

function ageLabel(days) {
  if (days === null || days === undefined) return DASH
  return days < 1 ? `${Math.round(days * 24)} hours old` : `${Math.round(days)} days old`
}

const liveTiles = computed(() => {
  const position = live.value
  return [
    { label: 'Latitude', value: position ? formatLatitude(position.lat, settings.coordinateFormat) : DASH },
    { label: 'Longitude', value: position ? formatLongitude(position.lon, settings.coordinateFormat) : DASH },
    { label: 'Altitude', value: position ? km(position.altKm) : DASH },
    {
      label: 'Velocity',
      value: position
        ? `${(position.speedKmS * KM_S_TO_KM_H).toLocaleString(undefined, { maximumFractionDigits: 0 })} km/h`
        : DASH
    }
  ]
})

const elementGroups = computed(() => {
  const e = elements.value
  const d = details.value
  return [
    {
      title: 'Orbit shape',
      rows: [
        { label: 'Perigee', value: km(e.perigeeKm), hint: 'Lowest point of the orbit above the surface' },
        { label: 'Apogee', value: km(e.apogeeKm), hint: 'Highest point of the orbit above the surface' },
        { label: 'Semi-major axis', value: km(e.semiMajorAxisKm), hint: 'Half the longest diameter of the orbit ellipse, from Earth\'s centre' },
        { label: 'Eccentricity', value: fixed(e.eccentricity, 7), hint: '0 is a perfect circle; closer to 1 is more stretched' }
      ]
    },
    {
      title: 'Orientation',
      rows: [
        { label: 'Inclination', value: fixed(e.inclination, 4, '°'), hint: 'Tilt of the orbit relative to the equator' },
        { label: 'RAAN', value: fixed(e.raan, 4, '°'), hint: 'Right ascension of the ascending node: where the orbit crosses the equator going north' },
        { label: 'Arg. of perigee', value: fixed(e.argOfPerigee, 4, '°'), hint: 'Angle from the ascending node to the lowest point' },
        { label: 'Mean anomaly', value: fixed(e.meanAnomaly, 4, '°'), hint: 'Where the satellite was along its orbit at the epoch' }
      ]
    },
    {
      title: 'Motion',
      rows: [
        { label: 'Period', value: fixed(e.periodMin, 2, ' min') },
        { label: 'Mean motion', value: fixed(e.meanMotion, 8, ' rev/day') },
        { label: 'Mean motion dot', value: scientific(e.meanMotionDot), hint: 'Rate of change of mean motion (rev/day²) / 2' },
        { label: 'B* drag term', value: scientific(e.bstar), hint: 'How strongly atmospheric drag slows the satellite' }
      ]
    },
    {
      title: 'Element set',
      rows: [
        { label: 'Epoch (UTC)', value: d.epochMs ? new Date(d.epochMs).toISOString().replace('T', ' ').slice(0, 19) : DASH },
        { label: 'Data age', value: ageLabel(d.ageDays) },
        { label: 'Revolution no.', value: e.revolutionNumber?.toLocaleString() ?? DASH, hint: 'Orbits completed at the epoch (wraps at 100,000)' },
        { label: 'Element set no.', value: e.elementSet ?? DASH },
        { label: 'Classification', value: e.classification ?? DASH }
      ]
    }
  ]
})

const rawTle = computed(() => (sat.value ? `${sat.value.name}\n${sat.value.tleLine1}\n${sat.value.tleLine2}` : ''))
const pageUrl = computed(() => window.location.href)

async function copy(text, what) {
  try {
    await navigator.clipboard.writeText(text)
    snackbar.text = `${what} copied to clipboard`
  } catch (error) {
    console.warn('Clipboard is not available', error)
    snackbar.text = `Could not copy the ${what.toLowerCase()}. Select it and copy manually.`
  }
  snackbar.show = true
}

onMounted(async () => {
  try {
    const result = await loadSatellites()
    satellites.value = result.satellites
  } catch (error) {
    console.error(error)
    errorMessage.value = 'Unable to load satellite data at this time. Please try again later.'
  } finally {
    isLoading.value = false
  }
})
</script>

<style scoped>
.detail {
  max-width: 1280px;
  padding: 16px 24px 40px;
}

.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 64px 0;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.title-block {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.min-w-0 {
  min-width: 0;
}

.badge {
  display: grid;
  place-items: center;
  flex: none;
  width: 52px;
  height: 52px;
  border-radius: 14px;
  font-weight: 700;
}

.detail-title {
  font-size: clamp(1.4rem, 3vw, 1.9rem);
  font-weight: 700;
  line-height: 1.15;
  overflow-wrap: anywhere;
}

.detail-meta {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.globe-card {
  height: 420px;
  overflow: hidden;
}

.panel {
  padding: 16px 20px 20px;
  height: 100%;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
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

.live-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #00e676;
  box-shadow: 0 0 0 0 rgba(0, 230, 118, 0.6);
  animation: live 2s infinite;
  flex: none;
}

@keyframes live {
  70% { box-shadow: 0 0 0 10px rgba(0, 230, 118, 0); }
  100% { box-shadow: 0 0 0 0 rgba(0, 230, 118, 0); }
}

.tiles {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.tile {
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(var(--v-theme-on-surface), 0.05);
}

.tile-label,
.group-title {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.tile-value {
  font-size: 1.05rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.element-groups {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 8px 32px;
}

.group-title {
  margin: 8px 0 2px;
  font-weight: 600;
}

.facts {
  margin: 0;
}

.fact {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 0;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.fact:last-child {
  border-bottom: none;
}

.fact dt {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  cursor: default;
}

.fact dd {
  margin: 0;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.tle {
  margin: 0;
  padding: 14px 16px;
  border-radius: 12px;
  background: #0b1020;
  color: #c8e6c9;
  font-family: ui-monospace, SFMono-Regular, Consolas, 'Liberation Mono', monospace;
  font-size: 0.8rem;
  line-height: 1.6;
  white-space: pre;
  overflow-x: auto;
}

@media (max-width: 599px) {
  .detail { padding: 12px 16px 32px; }
  .globe-card { height: 300px; }
}
</style>
