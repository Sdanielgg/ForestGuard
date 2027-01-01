<template>
  <section class="history">
    <h2>Histórico</h2>
    <button class="btn btn--secondary history__toggle" @click="toggleHistory">
      {{ open ? 'Fechar histórico' : 'Consultar histórico' }}
    </button>

    <div v-if="open">
      <p v-if="gameStore.decisionHistory.length === 0">Ainda não existem decisões registadas.</p>
      <ol v-else>
        <li v-for="entry in gameStore.decisionHistory" :key="entry.id || entry.nodeId">
          <h3>{{ entry.nodeId }} — {{ entry.label }}</h3>
          <p v-if="entry.type === 'decision'">Custo: {{ entry.cost }} créditos</p>
          <ul>
            <li v-for="metric in metrics" :key="metric.key">
              {{ metric.label }}: {{ entry.before[metric.key] }} → {{ entry.after[metric.key] }}
            </li>
          </ul>

          <div v-if="entry.type === 'delayed_effect'" class="history__cause">
            <label :for="`cause-${entry.id}`">Que decisão determinou este efeito do plano?</label>
            <select :id="`cause-${entry.id}`" v-model="selectedSources[entry.id]">
              <option value="">Seleciona uma decisão</option>
              <option v-for="source in sourcesFor(entry)" :key="source.nodeId" :value="source.nodeId">
                {{ source.nodeId }} — {{ source.label }}
              </option>
            </select>
            <button class="btn btn--secondary" :disabled="!selectedSources[entry.id]" @click="linkCause(entry)">
              Confirmar relação
            </button>
            <p v-if="linkFor(entry)">
              {{ linkFor(entry).isCorrect
                ? 'Correto: o plano escolhido no NO_01 determinou este efeito.'
                : 'Esta decisão não determinou o efeito do plano inicial. Tenta outra.' }}
            </p>
          </div>
        </li>
      </ol>
    </div>
  </section>
</template>

<script>
import { useGameStore } from '../stores/gameStore'

export default {
  data() {
    return {
      open: false,
      selectedSources: {},
      metrics: [
        { key: 'budget', label: 'Orçamento' },
        { key: 'fireRisk', label: 'Risco de incêndio' },
        { key: 'biodiversity', label: 'Biodiversidade' },
        { key: 'communityTrust', label: 'Confiança comunitária' },
        { key: 'resilience', label: 'Resiliência' }
      ]
    }
  },
  computed: {
    gameStore() {
      return useGameStore()
    }
  },
  created() {
    for (const link of this.gameStore.causalLinks) {
      this.selectedSources[link.currentEventId] = link.sourceNodeId
    }
  },
  methods: {
    toggleHistory() {
      this.open = !this.open
      if (this.open) this.gameStore.openHistory()
    },
    sourcesFor(entry) {
      const index = this.gameStore.decisionHistory.indexOf(entry)
      return this.gameStore.decisionHistory.slice(0, index).filter(item => item.type === 'decision')
    },
    linkFor(entry) {
      return this.gameStore.causalLinks.find(link => link.currentEventId === entry.id)
    },
    linkCause(entry) {
      this.gameStore.linkCauseDecision(entry.id, this.selectedSources[entry.id])
    }
  }
}
</script>
