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

const headers = [
  { title: 'Satellite Name', key: 'name', sortable: true },
  { title: 'TLE Line 1', key: 'tle1', sortable: false },
  { title: 'TLE Line 2', key: 'tle2', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false }
]

onMounted(async () => {
  const res = await fetch('https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle')
  const text = await res.text()
  const lines = text.trim().split('\n')

  for (let i = 0; i < lines.length; i += 3) {
    const name = lines[i]?.trim()
    const tle1 = lines[i + 1]?.trim()
    const tle2 = lines[i + 2]?.trim()

    if (name && tle1 && tle2) {
      satellites.value.push({ name, tle1, tle2 })
    }
  }
})

function selectSatellite(item) {
  console.log('Selected satellite:', item.name)
  // You can emit an event or save in store to visualize on globe
}
</script>
