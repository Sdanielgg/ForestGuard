<template>
  <main class="home">
    <h1>ForestGuard</h1>

    <p>Protege a Serra de Valverde através das tuas decisões.</p>

    <p v-if="authStore.isAuthenticated">
      Sessão iniciada como {{ authStore.user.name }}.
    </p>
    <RouterLink v-else to="/login">Iniciar sessão</RouterLink>
    <button v-if="authStore.isAuthenticated" @click="logout">
      Terminar sessão
    </button>
    <p v-if="gameStore.paused">Partida pausada. Podes continuar quando quiseres.</p>

    <section v-if="authStore.isAuthenticated">
      <h2>Histórico de partidas</h2>
      <p v-if="historyError" role="alert">{{ historyError }}</p>
      <p v-else-if="gameSessions.length === 0">Ainda não tens decisões guardadas.</p>

      <article v-for="game in gameSessions" :key="game.gameId">
        <h3>Partida {{ game.gameId.slice(0, 8) }}</h3>
        <p v-if="game.completed">
          Nível: {{ game.playerLevel }} · Pontos: {{ game.points }} · Final: {{ game.ending }}
        </p>
        <ul>
          <li v-for="entry in game.entries" :key="entry.id">
            <strong>{{ entry.nodeId }} — {{ entry.label }}</strong>
            <span v-if="entry.entryType === 'delayed_effect'">(evento diferido)</span>
            <p>
              Risco: {{ entry.before.fireRisk }}% → {{ entry.after.fireRisk }}%;
              biodiversidade: {{ entry.before.biodiversity }}% → {{ entry.after.biodiversity }}%;
              resiliência: {{ entry.before.resilience }}% → {{ entry.after.resilience }}%.
            </p>
          </li>
        </ul>
      </article>
    </section>

    <p v-if="gameStore.pendingHistory.length">Retoma a partida para guardar as decisões pendentes.</p>
    <button :disabled="gameStore.pendingHistory.length > 0" @click="newGame">Nova partida</button>
    <button v-if="hasSavedGame" @click="continueGame">
      Continuar partida
    </button>
  </main>
</template>

<script>
import { getUserGameHistory } from '../api/api'
import { useAuthStore } from '../stores/authStore'
import { useGameStore } from '../stores/gameStore'

const API_BASE_URL = 'http://localhost:3000'

export default {
  data() {
    return {
      userGameHistory: [],
      historyError: ''
    }
  },

  computed: {
    authStore() {
      return useAuthStore()
    },

    gameStore() {
      return useGameStore()
    },

    hasSavedGame() {
      return this.gameStore.currentGameId !== null
    },

    gameSessions() {
      const sessions = new Map()

      for (const entry of this.userGameHistory) {
        if (!entry.gameId) continue

        if (!sessions.has(entry.gameId)) {
          sessions.set(entry.gameId, {
            gameId: entry.gameId,
            entries: [],
            completed: false,
            points: entry.points,
            playerLevel: entry.playerLevel,
            ending: null
          })
        }

        const session = sessions.get(entry.gameId)
        session.entries.push(entry)
        if (entry.completed) {
          session.completed = true
          session.points = entry.points
          session.playerLevel = entry.playerLevel
          session.ending = entry.ending
        }
      }

      return Array.from(sessions.values()).reverse()
    }
  },

  async created() {
    const restoredGame = this.gameStore.loadGame()
    if (restoredGame && !this.gameStore.currentGameId) {
      this.gameStore.startGame(this.authStore.user?.id || null)
    }
    await this.loadUserGameHistory()
  },

  methods: {
    async loadUserGameHistory() {
      if (!this.authStore.isAuthenticated) return

      const userId = this.authStore.user.id
      try {
        const history = await getUserGameHistory(API_BASE_URL, userId)
        if (this.authStore.user?.id !== userId) return
        this.userGameHistory = history
        this.historyError = ''
      } catch (error) {
        if (this.authStore.user?.id !== userId) return
        this.historyError = error instanceof Error
          ? error.message
          : 'Não foi possível carregar o histórico de partidas.'
      }
    },

    logout() {
      this.authStore.logout()
      this.gameStore.loadGame()
      this.userGameHistory = []
      this.historyError = ''
    },

    newGame() {
      if (this.gameStore.pendingHistory.length > 0) return
      this.gameStore.resetGame()
      this.$router.push('/game')
    },

    continueGame() {
      this.gameStore.resumeGame()
      if (this.gameStore.completed) {
        this.$router.push(this.gameStore.quizFinished ? '/results' : '/quiz')
      } else {
        this.$router.push('/game')
      }
    }
  }
}
</script>
