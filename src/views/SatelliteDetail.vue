<template>
  <v-container class="detail">
    <v-btn to="/satellites" variant="text" prepend-icon="mdi-arrow-left" class="mb-2 px-1">
      Satellite catalog
    </v-btn>

    <EmptyState v-if="isLoading" loading text="Loading satellite…" />

    <v-alert v-else-if="errorMessage" type="error" variant="tonal">{{ errorMessage }}</v-alert>

    <EmptyState v-else-if="!sat" :text="`No satellite with NORAD ID ${route.params.id} is in the loaded data.`">
      <v-btn to="/satellites" variant="tonal">Browse the catalog</v-btn>
    </EmptyState>

    <template v-else>
      <DetailHeader :satellite="sat" @copy-link="copy(pageUrl, 'Link')" />

      <v-row dense>
        <v-col cols="12" lg="7">
          <v-card variant="flat" border rounded="xl" class="globe-card">
            <CesiumGlobe :selected-satellite="sat" />
          </v-card>
        </v-col>

        <v-col cols="12" lg="5">
          <LivePositionPanel :satellite="sat" />
        </v-col>

        <v-col cols="12" lg="7">
          <OrbitalElementsPanel :satellite="sat" />
        </v-col>

        <v-col cols="12" lg="5">
          <RawTlePanel :satellite="sat" @copy="copy($event, 'TLE')" />
        </v-col>
      </v-row>
    </template>

    <v-snackbar v-model="snackbar.show" :timeout="2000" location="bottom">{{ snackbar.text }}</v-snackbar>
  </v-container>
</template>

<script setup>
import { computed, reactive, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import EmptyState from '@/components/common/EmptyState.vue'
import DetailHeader from '@/components/satellite-detail/DetailHeader.vue'
import LivePositionPanel from '@/components/satellite-detail/LivePositionPanel.vue'
import OrbitalElementsPanel from '@/components/satellite-detail/OrbitalElementsPanel.vue'
import RawTlePanel from '@/components/satellite-detail/RawTlePanel.vue'
import { useSatelliteCatalog } from '@/composables/useSatelliteCatalog'

// Cesium is large; load it only once the page has a satellite to show
const CesiumGlobe = defineAsyncComponent(() => import('@/components/globe/CesiumGlobe.vue'))

const route = useRoute()
const { satellites, isLoading, errorMessage } = useSatelliteCatalog()
const snackbar = reactive({ show: false, text: '' })

const sat = computed(() => satellites.value.find(item => item.id === String(route.params.id)) ?? null)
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
</script>

<style scoped>
.detail {
  max-width: 1280px;
  padding: 16px 24px 40px;
}

.globe-card {
  height: 420px;
  overflow: hidden;
}

@media (max-width: 599px) {
  .detail { padding: 12px 16px 32px; }
  .globe-card { height: 300px; }
}
</style>
