// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import Home from '@/views/Home.vue'
import Globe from '@/views/Globe.vue'
import Satellites from '@/views/Satellites.vue'
import Settings from '@/views/Settings.vue'

const routes = [
  { path: '/', redirect: '/home' },
  { path: '/home', component: Home },
  { path: '/globe', component: Globe },
  { path: '/satellites', component: Satellites },
  { path: '/settings', component: Settings }
]

export const router = createRouter({
  history: createWebHistory(),
  routes
})
