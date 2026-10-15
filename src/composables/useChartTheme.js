import { computed } from 'vue'
import { useTheme } from 'vuetify'

// Neutral enough to read on both the light and the dark theme
export const CHART_GRID_COLOR = 'rgba(128, 128, 128, 0.2)'

// Colors that follow the app theme, for chart text and axes.
export function useChartTheme() {
  const theme = useTheme()
  const textColor = computed(() => theme.current.value.colors['on-surface'])
  return { textColor, gridColor: CHART_GRID_COLOR }
}
