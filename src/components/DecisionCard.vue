<template>
  <section>
    <h3>Escolhe uma medida</h3>
    <article v-for="choice in node.choices" :key="choice.id">
      <h4>{{ choice.label }}</h4>
      <p>Custo: {{ choice.cost }} créditos</p>
      <p>Alterações previstas:</p>
      <ul>
        <li v-for="(value, key) in choice.effects" :key="key">
          {{ effectLabel(key) }}: {{ value > 0 ? '+' : '' }}{{ value }}
        </li>
      </ul>
      <p v-if="choice.planId === 'mosaic'">
        Quando chegar a seca, o plano também reduzirá o risco em 15 e aumentará a resiliência em 10.
      </p>
      <p v-else-if="choice.planId === 'delay'">
        Quando chegar a seca, adiar pode aumentar o risco em mais 10, até ao limite de 100.
      </p>
      <p v-else-if="choice.planId === 'intensive_clearing'">
        Este plano não terá efeito adicional quando chegar a seca.
      </p>
      <button
        :disabled="disabled || !gameStore.canAffordChoice(choice.cost)"
        @click="$emit('choose', choice.id)"
      >
        Escolher {{ choice.label }}
      </button>
      <p v-if="!gameStore.canAffordChoice(choice.cost)">Orçamento insuficiente.</p>
    </article>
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
