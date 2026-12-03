// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'

// Every page is loaded on demand: the dashboard pulls in Chart.js, the globe pulls in three.js.
const routes = [
  { path: '/', redirect: '/home' },
  {
    path: '/home',
    component: () => import('@/views/Home.vue'),
    meta: { titleKey: 'nav.dashboard', icon: 'mdi-view-dashboard-outline' }
  },
  {
    path: '/mission',
    component: () => import('@/views/MissionControl.vue'),
    meta: { titleKey: 'nav.mission', icon: 'mdi-radar' }
  },
  {
    path: '/globe',
    component: () => import('@/views/Globe.vue'),
    meta: { titleKey: 'nav.globe', icon: 'mdi-earth' }
  },
  {
    path: '/satellites',
    component: () => import('@/views/Satellites.vue'),
    meta: { titleKey: 'nav.satellites', icon: 'mdi-satellite-variant' }
  },
  {
    path: '/satellites/:id',
    component: () => import('@/views/SatelliteDetail.vue'),
    meta: { titleKey: 'nav.satelliteDetails', icon: 'mdi-satellite-variant' }
  },
  {
    path: '/settings',
    component: () => import('@/views/Settings.vue'),
    meta: { titleKey: 'nav.settings', icon: 'mdi-cog-outline' }
  }
]

// meta.titleKey is an i18n key; App.vue turns it into the page and tab title
export const router = createRouter({
  history: createWebHistory(),
  routes
})
