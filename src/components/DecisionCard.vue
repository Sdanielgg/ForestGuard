<template>
  <section>
    <p class="eyebrow">O que vais fazer?</p>
    <h3>Escolhe uma medida</h3>
    <div class="decision-list">
      <button
        v-for="(choice, index) in node.choices"
        :key="choice.id"
        class="decision-card decision-card--button"
        type="button"
        :aria-label="`Escolher ${choice.label}`"
        :disabled="disabled || !gameStore.canAffordChoice(choice.cost)"
        @click="$emit('choose', choice.id)"
      >
        <span class="decision-card__letter">{{ String.fromCharCode(65 + index) }}</span>
        <span class="decision-card__copy">
          <h4>{{ choice.label }}</h4>
          <ul>
            <li v-for="(value, key) in choice.effects" :key="key">
              {{ effectLabel(key) }} {{ value > 0 ? '+' : '' }}{{ value }}
            </li>
          </ul>
        </span>
        <span class="decision-card__cost">
          <strong>{{ choice.cost }} cr.</strong>
          <p v-if="!gameStore.canAffordChoice(choice.cost)">Orçamento insuficiente</p>
        </span>
        <span class="decision-card__arrow" aria-hidden="true">→</span>
      </button>
    </div>
  </section>
</template>

<script>
import { useGameStore } from '../stores/gameStore'

export default {
  props: {
    node: { type: Object, required: true },
    disabled: { type: Boolean, default: false }
  },
  emits: ['choose'],
  computed: {
    gameStore() {
      return useGameStore()
    }
  },
  methods: {
    effectLabel(key) {
      const labels = {
        fireRisk: 'Risco de incêndio',
        biodiversity: 'Biodiversidade',
        communityTrust: 'Confiança comunitária',
        resilience: 'Resiliência'
      }
      return labels[key] || key
    }
  }
}
</script>
