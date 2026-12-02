<template>
  <v-container class="detail">
    <v-btn
      to="/satellites"
      variant="text"
      :prepend-icon="isRtl ? 'mdi-arrow-right' : 'mdi-arrow-left'"
      class="mb-2 px-1"
    >
      {{ t('detail.back') }}
    </v-btn>

    <EmptyState v-if="isLoading" loading :text="t('detail.loading')" />

    <v-alert v-else-if="errorKey" type="error" variant="tonal">{{ t(errorKey) }}</v-alert>

    <EmptyState v-else-if="!sat" :text="t('detail.notFound', { id: route.params.id })">
      <v-btn to="/satellites" variant="tonal">{{ t('detail.browse') }}</v-btn>
    </EmptyState>

    <template v-else>
      <DetailHeader :satellite="sat" @copy-link="copy(pageUrl, t('detail.link'))" />

      <v-row dense>
        <v-col cols="12" lg="7">
          <v-card variant="flat" border rounded="xl" class="globe-card">
            <EarthGlobe :selected-satellite="sat" />
          </v-card>
        </v-col>

        <v-col cols="12" lg="5">
          <LivePositionPanel :satellite="sat" />
        </v-col>

        <v-col cols="12" lg="7">
          <OrbitalElementsPanel :satellite="sat" />
        </v-col>

        <v-col cols="12" lg="5">
          <RawTlePanel :satellite="sat" @copy="copy($event, t('detail.tle'))" />
        </v-col>
      </v-row>
    </template>

    <v-snackbar v-model="snackbar.show" :timeout="2000" location="bottom">{{ snackbar.text }}</v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import { computed, reactive, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useLocale } from 'vuetify'
import EmptyState from '@/components/common/EmptyState.vue'
import DetailHeader from '@/components/satellite-detail/DetailHeader.vue'
import LivePositionPanel from '@/components/satellite-detail/LivePositionPanel.vue'
import OrbitalElementsPanel from '@/components/satellite-detail/OrbitalElementsPanel.vue'
import RawTlePanel from '@/components/satellite-detail/RawTlePanel.vue'
import { useSatelliteCatalog } from '@/composables/useSatelliteCatalog'

// three.js and globe.gl are large; load them only once the page has a satellite to show
const EarthGlobe = defineAsyncComponent(() => import('@/components/globe/EarthGlobe.vue'))

const route = useRoute()
const { t } = useI18n()
// "Back" points the other way in right-to-left languages
const { isRtl } = useLocale()
const { satellites, isLoading, errorKey } = useSatelliteCatalog()
const snackbar = reactive({ show: false, text: '' })

const sat = computed(() => satellites.value.find(item => item.id === String(route.params.id)) ?? null)
const pageUrl = computed(() => window.location.href)

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text)
    snackbar.text = t('detail.copied', { what })
  } catch (error) {
    console.warn('Clipboard is not available', error)
    snackbar.text = t('detail.copyFailed', { what })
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
  .detail {
    padding: 12px 16px 32px;
  }
  .globe-card {
    height: 300px;
  }
}
</style>
