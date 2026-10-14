<template>
  <v-container class="mission">
    <v-alert v-if="errorMessage" type="warning" variant="tonal" class="mb-4" closable>
      {{ errorMessage }}
    </v-alert>

    <v-row dense>
      <v-col cols="12" lg="4">
        <v-card variant="flat" border rounded="xl" class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Watchlist</h2>
              <p class="panel-sub">{{ watched.length }} of {{ MAX_WATCHED }} satellites under watch</p>
            </div>
          </div>

          <v-autocomplete
            v-model="addValue"
            :items="satellites"
            item-title="name"
            item-value="id"
            :disabled="isLoading || watched.length >= MAX_WATCHED"
            :placeholder="watched.length >= MAX_WATCHED ? 'Watchlist is full' : 'Add a satellite…'"
            prepend-inner-icon="mdi-plus"
            variant="solo-filled"
            density="compact"
            flat
            rounded="lg"
            hide-details
            hide-no-data
            class="mb-3"
            @update:model-value="addToWatchlist"
          />

          <v-skeleton-loader v-if="isLoading" type="list-item-two-line@4" />
          <template v-else>
            <p v-if="!watched.length" class="empty">
              Nothing is being watched. Add a satellite above or pick a preset.
            </p>
            <ul v-else class="watch-list">
              <li v-for="item in watchRows" :key="item.sat.id">
                <div
                  class="watch-row"
                  :class="{ active: item.sat.id === selectedId }"
                  role="button"
                  tabindex="0"
                  @click="selectedId = item.sat.id"
                  @keydown.enter="selectedId = item.sat.id"
                >
                  <span class="badge" :style="badgeStyle(item.orbit)">{{ item.orbit ?? '?' }}</span>
                  <span class="watch-main">
                    <span class="watch-name">{{ item.sat.name }}</span>
                    <span class="watch-sub">{{ item.summary }}</span>
                  </span>
                  <v-btn
                    icon="mdi-close"
                    size="x-small"
                    variant="text"
                    :aria-label="`Remove ${item.sat.name} from watchlist`"
                    @click.stop="removeFromWatchlist(item.sat.id)"
                  />
                </div>
              </li>
            </ul>

            <div v-if="presets.length" class="presets">
              <span class="presets-label">Quick add</span>
              <v-chip
                v-for="preset in presets"
                :key="preset.id"
                size="small"
                variant="tonal"
                prepend-icon="mdi-plus"
                :disabled="watched.length >= MAX_WATCHED"
                @click="addToWatchlist(preset.id)"
              >
                {{ preset.label }}
              </v-chip>
            </div>
          </template>
        </v-card>
      </v-col>

      <v-col cols="12" lg="8">
        <v-card variant="flat" border rounded="xl" class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">
                <span class="live-dot" />
                {{ selected ? selected.name : 'Mission view' }}
              </h2>
              <p class="panel-sub">
                {{ selected ? `NORAD ${selected.id} · live · previous, current and next orbit` : 'Select a satellite from the watchlist' }}
              </p>
            </div>
            <div v-if="selected" class="actions">
              <v-btn
                :to="{ path: '/globe', query: { sat: selected.id } }"
                color="primary"
                size="small"
                variant="flat"
                prepend-icon="mdi-earth"
              >
                Track in 3D
              </v-btn>
              <v-btn
                :to="{ path: '/satellites', query: { q: selected.id } }"
                size="small"
                variant="tonal"
                prepend-icon="mdi-table-search"
              >
                In catalog
              </v-btn>
            </div>
          </div>

          <v-skeleton-loader v-if="isLoading" type="image" max-height="280" />
          <template v-else-if="selected">
            <GroundTrackMap
              :track="track"
              :position="live"
              :label="selected.name"
              :fleet="fleetDots"
              @select="selectedId = $event"
            />
            <div class="telemetry">
              <div v-for="item in telemetry" :key="item.label" class="telemetry-item">
                <div class="telemetry-label">{{ item.label }}</div>
                <div class="telemetry-value">{{ item.value }}</div>
              </div>
            </div>
          </template>
          <p v-else class="empty">
            Add satellites to the watchlist to see their live position, ground track and orbit here.
          </p>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ref, shallowRef, computed, onMounted } from 'vue'
import GroundTrackMap from '@/components/home/GroundTrackMap.vue'
import { loadSatellites } from '@/services/tle'
import { ORBIT_CLASSES, classifyOrbit, orbitElements, tleDetails } from '@/services/stats'
import { useLiveSatellite } from '@/composables/useLiveSatellite'
import { useLiveFleet } from '@/composables/useLiveFleet'
import { useSettings } from '@/composables/useSettings'
import { formatDistance, formatLatitude, formatLongitude } from '@/utils/format'

const MAX_WATCHED = 12
const METERS_PER_KM = 1000
const KM_S_TO_KM_H = 3600
// Famous spacecraft offered as one-click additions
const PRESETS = [
  { id: '25544', label: 'ISS' },
  { id: '20580', label: 'Hubble' },
  { id: '48274', label: 'Tiangong' },
  { id: '33591', label: 'NOAA 19' }
]

const { settings } = useSettings()

const satellites = shallowRef([])
const isLoading = ref(true)
const errorMessage = ref('')
const addValue = ref(null)
const selectedId = ref(settings.watchlist[0] ?? null)

const satelliteById = computed(() => new Map(satellites.value.map(sat => [sat.id, sat])))

// Watchlist: saved NORAD ids that exist in the loaded catalog
const watched = computed(() =>
  settings.watchlist.map(id => satelliteById.value.get(id)).filter(Boolean)
)
const selected = computed(() => satelliteById.value.get(selectedId.value) ?? watched.value[0] ?? null)

const { live, track } = useLiveSatellite(() => selected.value)
const { positions } = useLiveFleet(() => watched.value)

const watchRows = computed(() =>
  watched.value.map(sat => {
    const elements = orbitElements(sat.tleLine2)
    const position = positions.value.get(sat.id)
    return {
      sat,
      orbit: elements ? classifyOrbit(elements) : null,
      summary: position
        ? `${position.lat.toFixed(1)}°, ${position.lon.toFixed(1)}° · ${formatDistance(position.altKm * METERS_PER_KM, settings.distanceUnit)}`
        : 'Position unavailable'
    }
  })
)

// Every other watched satellite, drawn as a clickable dot on the map
const fleetDots = computed(() =>
  watched.value.flatMap(sat => {
    const position = positions.value.get(sat.id)
    return position && sat.id !== selected.value?.id
      ? [{ id: sat.id, label: sat.name, lat: position.lat, lon: position.lon }]
      : []
  })
)

const presets = computed(() =>
  PRESETS.filter(({ id }) => satelliteById.value.has(id) && !settings.watchlist.includes(id))
)

function addToWatchlist(id) {
  addValue.value = null
  if (!id || settings.watchlist.includes(id) || settings.watchlist.length >= MAX_WATCHED) return
  // Replace the array so the settings watcher saves it
  settings.watchlist = [...settings.watchlist, id]
  selectedId.value = id
}

function removeFromWatchlist(id) {
  settings.watchlist = settings.watchlist.filter(item => item !== id)
  if (selectedId.value === id) selectedId.value = settings.watchlist[0] ?? null
}

function badgeStyle(orbit) {
  const color = ORBIT_CLASSES.find(cls => cls.key === orbit)?.color ?? '#9e9e9e'
  return { color, backgroundColor: `color-mix(in srgb, ${color} 16%, transparent)` }
}

function ageLabel(days) {
  if (days === null || days === undefined) return '—'
  return days < 1 ? `${Math.round(days * 24)} h` : `${Math.round(days)} d`
}

const telemetry = computed(() => {
  const sat = selected.value
  const elements = sat ? orbitElements(sat.tleLine2) : null
  const details = sat ? tleDetails(sat.tleLine1) : null
  const position = live.value
  const dash = '—'
  return [
    { label: 'Latitude', value: position ? formatLatitude(position.lat, settings.coordinateFormat) : dash },
    { label: 'Longitude', value: position ? formatLongitude(position.lon, settings.coordinateFormat) : dash },
    { label: 'Altitude', value: position ? formatDistance(position.altKm * METERS_PER_KM, settings.distanceUnit) : dash },
    { label: 'Velocity', value: position ? `${(position.speedKmS * KM_S_TO_KM_H).toLocaleString(undefined, { maximumFractionDigits: 0 })} km/h` : dash },
    { label: 'Orbit class', value: elements ? classifyOrbit(elements) : dash },
    { label: 'Period', value: elements ? `${elements.periodMin.toFixed(1)} min` : dash },
    { label: 'Inclination', value: elements ? `${elements.inclination.toFixed(2)}°` : dash },
    { label: 'Eccentricity', value: elements ? elements.eccentricity.toFixed(4) : dash },
    { label: 'Launch', value: details?.designator || dash },
    { label: 'TLE age', value: details ? ageLabel(details.ageDays) : dash }
  ]
})

onMounted(async () => {
  try {
    const result = await loadSatellites()
    satellites.value = result.satellites
    if (result.usedFallback) {
      errorMessage.value = 'Your selected data source is unavailable, so a backup source with fewer satellites is used. You can change the source in Settings → Data.'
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
.mission {
  max-width: 1280px;
  padding: 20px 24px 40px;
}

.panel {
  padding: 16px 20px 20px;
  height: 100%;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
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

.panel-head .panel-sub {
  margin-bottom: 0;
}

.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.empty {
  padding: 16px 0;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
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

/* Watchlist */
.watch-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 4px;
  max-height: 360px;
  overflow-y: auto;
}

.watch-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 6px 6px 8px;
  border-radius: 12px;
  border: 1px solid transparent;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}

.watch-row:hover,
.watch-row:focus-visible {
  background: rgba(var(--v-theme-on-surface), 0.05);
}

.watch-row.active {
  background: rgba(var(--v-theme-primary), 0.1);
  border-color: rgba(var(--v-theme-primary), 0.4);
}

.badge {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 40px;
  height: 32px;
  border-radius: 9px;
  font-size: 0.7rem;
  font-weight: 700;
}

.watch-main {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  line-height: 1.25;
}

.watch-name {
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.watch-sub {
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.presets {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.presets-label {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

/* Telemetry */
.telemetry {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 8px;
  margin-top: 12px;
}

.telemetry-item {
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(var(--v-theme-on-surface), 0.05);
}

.telemetry-label {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.telemetry-value {
  font-size: 0.95rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 599px) {
  .mission { padding: 16px 16px 32px; }
}
</style>
