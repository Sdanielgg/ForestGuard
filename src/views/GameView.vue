<template>
  <main v-if="node">
    <h1>{{ gameStore.currentChapter.title }}</h1>
    <Dashboard />
    <Badges />

    <h2>{{ node.title }}</h2>
    <p>{{ node.text }}</p>

    <section v-if="node.id === 'NO_05'">
      <h3>Consequências da seca e do plano inicial</h3>
      <p v-for="event in delayedEvents" :key="event.id">
        {{ event.label }} — risco: {{ event.before.fireRisk }} → {{ event.after.fireRisk }};
        resiliência: {{ event.before.resilience }} → {{ event.after.resilience }}.
      </p>
    </section>

    <DecisionCard v-if="!feedback" :node="node" @choose="selectChoice" />

    <section v-else>
      <h3>Resultado da decisão</h3>
      <p>{{ feedback.label }}</p>
      <p>Custo: {{ feedback.cost }} créditos</p>
      <p>Pontos obtidos: {{ feedback.after.userPoints - feedback.before.userPoints }}</p>
      <p>{{ feedbackSummary }}</p>
      <p>Valores antes → depois:</p>
      <ul>
        <li v-for="metric in metrics" :key="metric.key">
          {{ metric.label }}: {{ feedback.before[metric.key] }} → {{ feedback.after[metric.key] }}
        </li>
      </ul>
      <button @click="continueGame">Continuar</button>
    </section>

    <History />
  </main>
  <p v-else-if="error">{{ error }}</p>
  <p v-else>A carregar...</p>
</template>

<script>
import Dashboard from '../components/Dashboard.vue'
import DecisionCard from '../components/DecisionCard.vue'
import History from '../components/History.vue'
import Badges from '../components/Badges.vue'
import { useGameStore } from '../stores/gameStore'

export default {
  components: { Dashboard, DecisionCard, History, Badges },
  data() {
    return {
      error: '',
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
    },
    node() {
      return this.gameStore.getCurrentNode
    },
    feedback() {
      return this.gameStore.decisionHistory.find(
        entry => entry.type === 'decision' && entry.nodeId === this.gameStore.currentNode
      )
    },
    feedbackSummary() {
      if (!this.feedback) return ''
      const labels = {
        fireRisk: 'o risco de incêndio',
        biodiversity: 'a biodiversidade',
        communityTrust: 'a confiança comunitária',
        resilience: 'a resiliência'
      }
      const changes = this.metrics.slice(1).flatMap(metric => {
        const difference = this.feedback.after[metric.key] - this.feedback.before[metric.key]
        if (difference === 0) return []
        return [`${difference > 0 ? 'aumentou' : 'reduziu'} ${labels[metric.key]}`]
      })
      return changes.length
        ? `A medida ${changes.join(', ')}.`
        : 'Os indicadores mantiveram-se nos mesmos valores.'
    },
    delayedEvents() {
      return this.gameStore.decisionHistory.filter(
        entry => entry.type === 'drought' || entry.type === 'delayed_effect'
      )
    }
  },
  async created() {
    this.gameStore.loadGame()
    if (this.gameStore.completed) {
      this.$router.replace(this.gameStore.quizFinished ? '/results' : '/quiz')
      return
    }

    try {
      await this.gameStore.fetchNodes()
      this.gameStore.openDashboard()
    } catch (error) {
      this.error = 'Não foi possível carregar as decisões. Verifica se o json-server está a funcionar.'
    }
  },
  methods: {
    selectChoice(choiceId) {
      this.gameStore.chooseOption(this.node.id, choiceId)
    },
    continueGame() {
      if (this.node.nextNode) {
        if (this.gameStore.goToNode(this.node.nextNode)) this.gameStore.openDashboard()
      } else if (this.gameStore.finishGame()) {
        this.$router.push('/quiz')
      }
    }
  }
}
</script>
