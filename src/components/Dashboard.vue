<template>
  <section class="dashboard">
    <div class="dashboard__heading">
      <div>
        <p class="dashboard__eyebrow">Estado da serra</p>
        <h2 id="dashboard-title">Painel de gestão</h2>
      </div>
      <p class="dashboard__level">
        {{ gameStore.levelLabel }} · {{ gameStore.userPoints }}/60 pontos
      </p>
    </div>

    <div class="dashboard__metrics">
      <article
        v-for="metric in metrics"
        :key="metric.label"
        class="dashboard__metric"
      >
        <h3>{{ metric.label }}</h3>
        <p>{{ metric.value }}</p>
      </article>
    </div>

    <div class="dashboard__progress">
      <label for="decision-progress">
        Progresso: {{ decisionCount }}/6 decisões
      </label>
      <progress
        id="decision-progress"
        :value="decisionCount"
        max="6"
        aria-label="Progresso das decisões"
      />
    </div>

  </section>
</template>

<script>
import { useGameStore } from '../stores/gameStore'

export default {
  computed: {
    gameStore() {
      return useGameStore()
    },

    decisionCount() {
      return this.gameStore.decisionHistory.filter(
        entry => entry.type === 'decision'
      ).length
    },

    metrics() {
      return [
        { label: 'Orçamento', value: `${this.gameStore.budget} créditos` },
        { label: 'Risco de incêndio', value: `${this.gameStore.fireRisk}%` },
        { label: 'Biodiversidade', value: `${this.gameStore.biodiversity}%` },
        { label: 'Confiança comunitária', value: `${this.gameStore.communityTrust}%` },
        { label: 'Resiliência', value: `${this.gameStore.resilience}%` }
      ]
    }
  }
}
</script>