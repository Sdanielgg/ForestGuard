import { describe, expect, it } from 'vitest'
import { createPinia } from 'pinia'
import { mount } from '@vue/test-utils'
import Dashboard from '../components/Dashboard.vue'

describe('Dashboard', () => {
  it('shows current indicators and decision progress', () => {
    const pinia = createPinia()
    const wrapper = mount(Dashboard, {
      global: {
        plugins: [pinia]
      }
    })

    expect(wrapper.text()).toContain('100 créditos')
    expect(wrapper.text()).toContain('Progresso: 0/6 decisões')
  })
})
