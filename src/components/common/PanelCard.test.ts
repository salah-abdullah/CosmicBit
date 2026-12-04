import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PanelCard from './PanelCard.vue'

// Vuetify is not installed in tests: v-card renders as a plain element with its slot
const stubs = { 'v-card': { template: '<div><slot /></div>' } }

describe('PanelCard', () => {
  it('shows the title and subtitle props', () => {
    const wrapper = mount(PanelCard, { props: { title: 'Orbit', subtitle: 'Last hour' }, global: { stubs } })
    expect(wrapper.find('.panel-title').text()).toBe('Orbit')
    expect(wrapper.find('.panel-sub').text()).toBe('Last hour')
  })

  it('renders the default, title and actions slots', () => {
    const wrapper = mount(PanelCard, {
      props: { title: 'ignored' },
      slots: { default: '<p class="body">Body</p>', title: 'Custom title', actions: '<button>Go</button>' },
      global: { stubs }
    })
    expect(wrapper.find('.body').exists()).toBe(true)
    expect(wrapper.find('.panel-title').text()).toBe('Custom title')
    expect(wrapper.find('.panel-actions button').exists()).toBe(true)
  })

  it('hides the actions area and the live dot by default', () => {
    const wrapper = mount(PanelCard, { global: { stubs } })
    expect(wrapper.find('.panel-actions').exists()).toBe(false)
    expect(wrapper.find('.live-dot').exists()).toBe(false)
  })

  it('shows the live dot when live is set', () => {
    const wrapper = mount(PanelCard, { props: { live: true }, global: { stubs } })
    expect(wrapper.find('.live-dot').exists()).toBe(true)
  })
})
