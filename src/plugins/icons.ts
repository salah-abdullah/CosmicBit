// Icon set: bundles only the Material Design Icons used in the app (@mdi/js, Apache-2.0)
// instead of the whole icon font. Templates keep writing 'mdi-<name>'; add new icons here.
import {
  mdiAlertOutline,
  mdiArrowDown,
  mdiArrowExpandVertical,
  mdiArrowLeft,
  mdiArrowRight,
  mdiArrowUp,
  mdiArrowUpBoldCircleOutline,
  mdiCheckCircleOutline,
  mdiChevronDown,
  mdiChevronLeft,
  mdiChevronRight,
  mdiCircleMedium,
  mdiClose,
  mdiCloudOffOutline,
  mdiCog,
  mdiCogOutline,
  mdiContentCopy,
  mdiCrosshairsGps,
  mdiDatabaseOutline,
  mdiEarth,
  mdiFullscreen,
  mdiFullscreenExit,
  mdiHome,
  mdiInformationOutline,
  mdiLabelOutline,
  mdiLinkVariant,
  mdiMagnify,
  mdiOrbit,
  mdiPaletteOutline,
  mdiPlus,
  mdiRadar,
  mdiRadioboxBlank,
  mdiRadioboxMarked,
  mdiRefresh,
  mdiRestore,
  mdiSatelliteUplink,
  mdiSatelliteVariant,
  mdiSpeedometer,
  mdiStar,
  mdiStarOutline,
  mdiTimerSand,
  mdiTranslate,
  mdiViewDashboardOutline,
  mdiWeatherNight,
  mdiWeatherSunny
} from '@mdi/js'
import { h, type Component } from 'vue'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'
import type { IconSet, IconOptions } from 'vuetify'

const ICON_PATHS: Record<string, string> = {
  'mdi-alert-outline': mdiAlertOutline,
  'mdi-arrow-down': mdiArrowDown,
  'mdi-arrow-expand-vertical': mdiArrowExpandVertical,
  'mdi-arrow-left': mdiArrowLeft,
  'mdi-arrow-right': mdiArrowRight,
  'mdi-arrow-up': mdiArrowUp,
  'mdi-arrow-up-bold-circle-outline': mdiArrowUpBoldCircleOutline,
  'mdi-check-circle-outline': mdiCheckCircleOutline,
  'mdi-chevron-down': mdiChevronDown,
  'mdi-chevron-left': mdiChevronLeft,
  'mdi-chevron-right': mdiChevronRight,
  'mdi-circle-medium': mdiCircleMedium,
  'mdi-close': mdiClose,
  'mdi-cloud-off-outline': mdiCloudOffOutline,
  'mdi-cog': mdiCog,
  'mdi-cog-outline': mdiCogOutline,
  'mdi-content-copy': mdiContentCopy,
  'mdi-crosshairs-gps': mdiCrosshairsGps,
  'mdi-database-outline': mdiDatabaseOutline,
  'mdi-earth': mdiEarth,
  'mdi-fullscreen': mdiFullscreen,
  'mdi-fullscreen-exit': mdiFullscreenExit,
  'mdi-home': mdiHome,
  'mdi-information-outline': mdiInformationOutline,
  'mdi-label-outline': mdiLabelOutline,
  'mdi-link-variant': mdiLinkVariant,
  'mdi-magnify': mdiMagnify,
  'mdi-orbit': mdiOrbit,
  'mdi-palette-outline': mdiPaletteOutline,
  'mdi-plus': mdiPlus,
  'mdi-radar': mdiRadar,
  'mdi-radiobox-blank': mdiRadioboxBlank,
  'mdi-radiobox-marked': mdiRadioboxMarked,
  'mdi-refresh': mdiRefresh,
  'mdi-restore': mdiRestore,
  'mdi-satellite-uplink': mdiSatelliteUplink,
  'mdi-satellite-variant': mdiSatelliteVariant,
  'mdi-speedometer': mdiSpeedometer,
  'mdi-star': mdiStar,
  'mdi-star-outline': mdiStarOutline,
  'mdi-timer-sand': mdiTimerSand,
  'mdi-translate': mdiTranslate,
  'mdi-view-dashboard-outline': mdiViewDashboardOutline,
  'mdi-weather-night': mdiWeatherNight,
  'mdi-weather-sunny': mdiWeatherSunny
}

// Vuetify's own icons (checkboxes, carets, ...) arrive as SVG paths, so unknown names pass through
const mdiPaths: IconSet = {
  component: props => {
    const icon = typeof props.icon === 'string' ? (ICON_PATHS[props.icon] ?? props.icon) : props.icon
    return h(mdi.component as Component, { ...props, icon })
  }
}

export const icons: IconOptions = {
  defaultSet: 'mdi',
  aliases,
  sets: { mdi: mdiPaths }
}
