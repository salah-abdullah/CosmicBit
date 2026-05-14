<template>
  <v-card title="Active Satellites" flat>
    <template v-slot:text>
      <v-text-field
        v-model="search"
        label="Search Satellite"
        prepend-inner-icon="mdi-magnify"
        variant="outlined"
        hide-details
        single-line
      ></v-text-field>
    </template>

    <v-alert v-if="errorMessage" type="error" dense class="mb-4">
      {{ errorMessage }}
    </v-alert>

    <v-data-table
      :headers="headers"
      :items="satellites"
      :search="search"
      :items-per-page="10"
      class="elevation-1"
    >
      <template v-slot:item.actions="{ item }">
        <v-btn icon @click="selectSatellite(item)">
          <v-icon>mdi-eye</v-icon>
        </v-btn>
      </template>
    </v-data-table>
  </v-card>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const search = ref('')
const satellites = ref([])
const errorMessage = ref('')

const headers = [
  { title: 'Satellite Name', key: 'name', sortable: true },
  { title: 'TLE Line 1', key: 'tle1', sortable: false },
  { title: 'TLE Line 2', key: 'tle2', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false }
]

function parseTleText(text) {
  const lines = text.trim().split('\n')
  const parsed = []

  for (let i = 0; i < lines.length; i += 3) {
    const name = lines[i]?.trim()
    const tle1 = lines[i + 1]?.trim()
    const tle2 = lines[i + 2]?.trim()

    if (name && tle1 && tle2) {
      parsed.push({ name, tle1, tle2 })
    }
  }

  return parsed
}

onMounted(async () => {
  const sources = [
    'https://celestrak.org/NORAD/elements/active.txt',
    'https://celestrak.org/NORAD/elements/stations.txt'
  ]

  for (const source of sources) {
    try {
      const res = await fetch(source)
      if (!res.ok) {
        throw new Error(`${res.status} ${res.statusText}`)
      }

      const text = await res.text()
      satellites.value = parseTleText(text)
      errorMessage.value = ''
      return
    } catch (error) {
      console.warn(`Failed to load satellite data from ${source}:`, error)
      if (source === sources[0]) {
        errorMessage.value = 'Active satellite data is temporarily unavailable. Showing station TLEs instead.'
      }
    }
  }

  if (satellites.value.length === 0) {
    errorMessage.value = 'Unable to load satellite TLE data at this time. Please try again later.'
  }
})

function selectSatellite(item) {
  console.log('Selected satellite:', item.name)
  // You can emit an event or save in store to visualize on globe
}
</script>
