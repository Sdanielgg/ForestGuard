<template>
  <div class="game">
    <header class="app-header">
      <RouterLink class="brand" to="/" aria-label="ForestGuard — início">
        <span class="brand__monogram">FG</span>
        <span class="brand__name">ForestGuard</span>
      </RouterLink>
      <span class="app-header__spacer"></span>
      <button class="btn btn--secondary" type="button" @click="$router.push('/')">
        Histórico
      </button>
    </p>

    <DecisionCard
      v-if="!feedback"
      :node="node"
      :disabled="isSaving || pendingHistory.length > 0"
      @choose="selectChoice"
    />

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
      <p v-if="gameStore.ending">Desfecho: {{ gameStore.ending }}</p>
      <button
        class="btn btn--secondary"
        type="button"
        :disabled="isSaving || pendingHistory.length > 0"
        @click="pauseGame"
      >
        Parar partida
      </button>
    </header>

    <main v-if="node" class="game__content">
      <section>
        <p class="eyebrow game__chapter">
          {{ gameStore.currentChapter.title }} · {{ gameStore.currentChapter.subtitle || 'Decisão da serra' }}
        </p>
        <h1 class="game__title">{{ node.title }}</h1>

        <section class="game__scene">
          <h2>{{ node.title }}</h2>
          <p>{{ node.text }}</p>

          <section v-if="node.id === 'NO_05'">
            <h3>Consequências da seca e do plano inicial</h3>
            <p v-for="event in delayedEvents" :key="event.id">
              {{ event.label }} — risco: {{ event.before.fireRisk }} → {{ event.after.fireRisk }};
              resiliência: {{ event.before.resilience }} → {{ event.after.resilience }}.
            </p>
          </section>

          <p v-if="historyNotice" class="status" role="status">{{ historyNotice }}</p>
          <p v-if="error" class="status status--error" role="alert">{{ error }}</p>
          <p v-if="historyError" class="status status--error" role="alert">
            {{ historyError }}
            <button class="btn btn--secondary" type="button" :disabled="isSaving" @click="retryPendingHistory">
              {{ isSaving ? 'A guardar...' : 'Tentar guardar novamente' }}
            </button>
          </p>

          <DecisionCard
            v-if="!feedback"
            :node="node"
            :disabled="isSaving || pendingHistory.length > 0"
            @choose="selectChoice"
          />

          <section v-else class="feedback">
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
            <p v-if="gameStore.completed">Desfecho: {{ gameStore.ending }}</p>
            <button
              class="btn"
              type="button"
              :disabled="isSaving || pendingHistory.length > 0"
              @click="continueGame"
            >
              Continuar
            </button>
          </section>

          <History />
        </section>
      </section>

      <aside class="game__right">
        <Dashboard />
        <div class="game__landscape" role="img" aria-label="Paisagem da Serra de Valverde"></div>
        <Badges />
      </aside>
    </main>
    <p v-else-if="error" class="status status--error" role="alert">{{ error }}</p>
    <p v-else>A carregar...</p>
  </div>
</template>

<script>
import { postGameDecision } from '../api/api'
import Badges from '../components/Badges.vue'
import Dashboard from '../components/Dashboard.vue'
import DecisionCard from '../components/DecisionCard.vue'
import History from '../components/History.vue'
import { useAuthStore } from '../stores/authStore'
import { useGameStore } from '../stores/gameStore'

const API_BASE_URL = 'http://localhost:3000'

export default {
  components: { Dashboard, DecisionCard, History, Badges },

  data() {
    return {
      error: '',
      historyNotice: '',
      historyError: '',
      isSaving: false,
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
    authStore() {
      return useAuthStore()
    },

    gameStore() {
      return useGameStore()
    },

    pendingHistory() {
      return this.gameStore.pendingHistory
    },

    isRunLinkedToUser() {
      return this.authStore.isAuthenticated &&
        this.gameStore.currentGameUserId === this.authStore.user.id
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
    this.gameStore.startGame(this.authStore.user?.id || null)
    this.gameStore.resumeGame()

    if (this.gameStore.completed) {
      this.$router.replace(this.gameStore.quizFinished ? '/results' : '/quiz')
      return
    }

    try {
      await this.gameStore.fetchNodes()
      this.gameStore.openDashboard()
      if (this.pendingHistory.length > 0) await this.retryPendingHistory()
    } catch (error) {
      this.error = 'Não foi possível carregar as decisões. Verifica se o json-server está a funcionar.'
    }
  },

  methods: {
    pauseGame() {
      this.gameStore.pauseGame()
      this.$router.push('/')
    },

    async selectChoice(choiceId) {
      if (this.isSaving || this.pendingHistory.length > 0) return
      if (!this.gameStore.chooseOption(this.node.id, choiceId)) return

      if (!this.isRunLinkedToUser) {
        this.historyNotice = this.authStore.isAuthenticated
          ? 'Esta partida não está associada à conta atual; inicia uma nova partida para guardar o histórico.'
          : 'Esta partida não está associada a uma conta. Inicia sessão e começa uma nova partida para guardar as decisões.'
        return
      }

      this.historyNotice = ''
      this.historyError = ''
      await this.retryPendingHistory()
    },

    async retryPendingHistory() {
      if (this.isSaving || !this.isRunLinkedToUser) return
      this.isSaving = true
      const gameId = this.gameStore.currentGameId

      while (this.pendingHistory.length > 0 && this.gameStore.currentGameId === gameId) {
        try {
          const entry = this.pendingHistory[0]
          await postGameDecision(API_BASE_URL, entry)
          if (this.gameStore.currentGameId !== gameId || !this.isRunLinkedToUser) break
          if (this.pendingHistory[0]?.eventId === entry.eventId) {
            this.pendingHistory.shift()
            this.gameStore.saveGame()
          }
        } catch (error) {
          this.historyError = error instanceof Error
            ? error.message
            : 'Não foi possível guardar a decisão.'
          this.isSaving = false
          return
        }
      }

      this.historyError = ''
      this.isSaving = false
    },

    async continueGame() {
      if (this.isSaving || this.pendingHistory.length > 0) return

      const nextNode = this.node.nextNode
      if (!nextNode) {
        if (this.gameStore.finishGame()) await this.$router.push('/quiz')
        else this.error = 'Não foi possível terminar a partida.'
        return
      }

      const historyLength = this.gameStore.decisionHistory.length
      if (!this.gameStore.goToNode(nextNode)) {
        this.error = 'Não foi possível avançar para a próxima decisão.'
        return
      }
      this.gameStore.openDashboard()

      const newEvents = this.gameStore.decisionHistory.slice(historyLength)
      if (newEvents.length === 0) return
      if (!this.isRunLinkedToUser) {
        this.historyNotice = this.authStore.isAuthenticated
          ? 'Esta partida não está associada à conta atual; as novas consequências não serão guardadas no histórico.'
          : 'Inicia sessão e começa uma nova partida para guardar as decisões no histórico.'
        return
      }

      await this.retryPendingHistory()
    }
  }
}
</script>
