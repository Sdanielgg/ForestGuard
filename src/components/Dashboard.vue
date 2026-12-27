<template>
  <section class="dashboard">
    <div class="dashboard__heading">
      <div>
        <p class="dashboard__eyebrow">Estado da serra</p>
        <h2 id="dashboard-title">Estado da serra</h2>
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
        <progress
          v-if="metric.numeric !== null"
          :value="metric.numeric"
          max="100"
          :aria-label="metric.label"
        ></progress>
      </article>
    </div>

    <ProgressBar :value="decisionCount" />
  </section>
</template>

<script>
import { useGameStore } from '../stores/gameStore'
import ProgressBar from './ProgressBar.vue'

export default {
  components: { ProgressBar },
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
        { label: 'Orçamento', value: `${this.gameStore.budget} créditos`, numeric: null },
        { label: 'Risco de incêndio', value: `${this.gameStore.fireRisk}%`, numeric: this.gameStore.fireRisk },
        { label: 'Biodiversidade', value: `${this.gameStore.biodiversity}%`, numeric: this.gameStore.biodiversity },
        { label: 'Confiança', value: `${this.gameStore.communityTrust}%`, numeric: this.gameStore.communityTrust },
        { label: 'Resiliência', value: `${this.gameStore.resilience}%`, numeric: this.gameStore.resilience }
      ]
    }
  }
}
</script>
