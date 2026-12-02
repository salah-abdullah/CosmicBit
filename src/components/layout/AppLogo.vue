<template>
  <span class="app-logo">
    <!-- Same file as the browser favicon, so the app and the tab always match -->
    <img src="/favicon.svg" :width="size" :height="size" alt="" class="mark" />
    <span v-if="withName" class="wordmark">Cosmic<span class="wordmark-light">Bit</span></span>
  </span>
</template>

<script setup lang="ts">
defineProps({
  size: { type: Number, default: 28 },
  // Show the "CosmicBit" wordmark next to the mark
  withName: { type: Boolean, default: false }
})
</script>

<style scoped>
.app-logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.mark {
  display: block;
  flex: none;
}

.wordmark {
  font-family: 'Space Grotesk', 'Roboto', sans-serif;
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1;
  white-space: nowrap;
}

.wordmark-light {
  font-weight: 400;
  opacity: 0.6;
}
</style>
