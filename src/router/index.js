// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import Home from '@/views/Home.vue'

// Globe and Satellites pull in Cesium, so load them on demand.
const routes = [
  { path: '/', redirect: '/home' },
  { path: '/home', component: Home, meta: { title: 'Dashboard', icon: 'mdi-view-dashboard-outline' } },
  { path: '/mission', component: () => import('@/views/MissionControl.vue'), meta: { title: 'Mission control', icon: 'mdi-radar' } },
  { path: '/globe', component: () => import('@/views/Globe.vue'), meta: { title: 'Globe', icon: 'mdi-earth' } },
  { path: '/satellites', component: () => import('@/views/Satellites.vue'), meta: { title: 'Satellites', icon: 'mdi-satellite-variant' } },
  { path: '/satellites/:id', component: () => import('@/views/SatelliteDetail.vue'), meta: { title: 'Satellite details', icon: 'mdi-satellite-variant' } },
  { path: '/settings', component: () => import('@/views/Settings.vue'), meta: { title: 'Settings', icon: 'mdi-cog-outline' } }
]

const APP_NAME = 'CosmicBit'

export const router = createRouter({
  history: createWebHistory(),
  routes
})

// Browser tab shows the current page, e.g. "Globe · CosmicBit"
router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · ${APP_NAME}` : APP_NAME
})
