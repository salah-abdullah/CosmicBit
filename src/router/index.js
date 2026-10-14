// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import Home from '@/views/Home.vue'

// Globe and Satellites pull in Cesium, so load them on demand.
const routes = [
  { path: '/', redirect: '/home' },
  { path: '/home', component: Home },
  { path: '/globe', component: () => import('@/views/Globe.vue') },
  { path: '/satellites', component: () => import('@/views/Satellites.vue') },
  { path: '/settings', component: () => import('@/views/Settings.vue') }
]

export const router = createRouter({
  history: createWebHistory(),
  routes
})
