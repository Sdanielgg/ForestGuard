<template>
  <div class="home">
    <header class="app-header">
      <RouterLink class="brand" to="/" aria-label="ForestGuard — início">
        <span class="brand__monogram">FG</span>
        <span class="brand__name">ForestGuard</span>
      </RouterLink>
      <span class="app-header__spacer"></span>
      <span v-if="authStore.isAuthenticated" class="session-status">
        Sessão iniciada como {{ authStore.user.name }}
      </span>
      <RouterLink v-if="!authStore.isAuthenticated" class="btn btn--secondary" to="/login">
        Iniciar sessão
      </RouterLink>
      <button v-else class="btn btn--secondary" type="button" @click="logout">
        Terminar sessão
      </button>
    </header>

    <main>
      <section class="home__hero">
        <div class="home__copy">
          <p class="eyebrow">Serra de Valverde</p>
          <h1 class="home__title">Protege a Serra<br>de Valverde.</h1>
          <p class="home__description">
            O verão aproxima-se. Decide como usar os recursos da serra para reduzir o risco de incêndio,
            proteger a floresta e apoiar a comunidade.
          </p>

          <div class="home__actions">
            <button class="btn" type="button" :disabled="hasIncompleteGame" @click="newGame">
              Nova partida
            </button>
            <button v-if="canContinueSavedGame" class="btn btn--secondary" type="button" @click="continueGame">
              Continuar partida
            </button>
          </div>

          <div class="home__conditions" aria-label="Condições da partida">
            <span class="tag">100 créditos</span>
            <span class="tag">6 decisões</span>
            <span class="tag">3 capítulos</span>
          </div>

          <p v-if="gameStore.paused" class="status" role="status">
            Partida pausada. Podes continuar quando quiseres.
          </p>
        </div>

        <div class="home__image" role="img" aria-label="Paisagem da Serra de Valverde">
          <img src="../assets/serra-valverde.png" alt="Paisagem montanhosa da Serra de Valverde">
          <div class="home__image-caption">
            <p>Aldeias · Campos · Floresta nativa</p>
            <strong>Serra de Valverde</strong>
          </div>
        </div>
      </section>

      <section v-if="authStore.isAuthenticated" class="home__history history">
        <h2>Histórico de partidas</h2>
        <p v-if="historyError" class="status status--error" role="alert">{{ historyError }}</p>
        <p v-else-if="gameSessions.length === 0">Ainda não tens decisões guardadas.</p>

        <div v-else class="game-history-grid">
          <article v-for="game in gameSessions" :key="game.gameId" class="game-history-card">
            <div class="game-history-card__top">
              <div>
                <p class="game-history-card__date">{{ formatDate(game.createdAt) }}</p>
                <h3>Partida {{ game.gameId.slice(0, 8).toUpperCase() }}</h3>
              </div>
              <span :class="['game-history-card__status', game.completed ? 'is-complete' : 'is-progress']">
                {{ game.completed ? 'Concluída' : 'Em progresso' }}
              </span>
            </div>

            <p v-if="game.completed" class="game-history-card__ending">
              {{ game.ending }}
            </p>
            <p v-else class="game-history-card__ending">
              {{ decisionCount(game) }} de 6 decisões
            </p>

            <div class="game-history-card__stats">
              <div>
                <span>Pontos</span>
                <strong>{{ game.points }}/60</strong>
              </div>
              <div>
                <span>Nível</span>
                <strong>{{ game.playerLevel || 'Vigilante' }}</strong>
              </div>
              <div>
                <span>Decisões</span>
                <strong>{{ decisionCount(game) }}</strong>
              </div>
            </div>

            <div class="game-history-card__actions">
              <button
                v-if="canContinueGame(game)"
                class="btn game-history-card__button"
                type="button"
                aria-label="Continuar partida"
                @click="continueGame"
              >
                Continuar partida
                <span aria-hidden="true">→</span>
              </button>
              <button
                class="btn btn--secondary game-history-card__button"
                type="button"
                aria-label="Mais detalhes"
                @click="openGameDetails(game)"
              >
                Mais detalhes
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </article>
        </div>
      </section>
    </main>

    <div
      v-if="selectedGame"
      class="game-modal-backdrop"
      role="presentation"
      @click.self="closeGameDetails"
    >
      <section
        class="game-modal"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="`game-modal-title-${selectedGame.gameId}`"
      >
        <header class="game-modal__header">
          <div>
            <p class="eyebrow">{{ formatDate(selectedGame.createdAt) }}</p>
            <h2 :id="`game-modal-title-${selectedGame.gameId}`">
              Partida {{ selectedGame.gameId.slice(0, 8).toUpperCase() }}
            </h2>
          </div>
          <button class="game-modal__close" type="button" aria-label="Fechar detalhes" @click="closeGameDetails">
            ×
          </button>
        </header>

        <div class="game-modal__summary">
          <div class="game-modal__outcome">
            <span>{{ selectedGame.completed ? 'Desfecho' : 'Estado da partida' }}</span>
            <strong>{{ selectedGame.completed ? selectedGame.ending : 'Em progresso' }}</strong>
          </div>
          <div>
            <span>Nível</span>
            <strong>{{ selectedGame.playerLevel || 'Vigilante' }}</strong>
          </div>
          <div>
            <span>Pontos</span>
            <strong>{{ selectedGame.points || 0 }}/60</strong>
          </div>
          <div>
            <span>Decisões</span>
            <strong>{{ decisionCount(selectedGame) }}/6</strong>
          </div>
        </div>

        <section v-if="finalState" class="game-modal__metrics">
          <h3>Estado final da serra</h3>
          <div class="game-modal__metrics-grid">
            <article v-for="metric in finalMetrics" :key="metric.key">
              <div class="game-modal__metric-label">
                <span>{{ metric.label }}</span>
                <strong>{{ finalState[metric.key] }}{{ metric.suffix }}</strong>
              </div>
              <progress :value="finalState[metric.key]" max="100" :aria-label="metric.label"></progress>
            </article>
          </div>
        </section>

        <section class="game-modal__timeline">
          <h3>Percurso da partida</h3>
          <details
            v-for="chapter in selectedGameChapters"
            :key="chapter.number"
            class="game-modal__chapter"
          >
            <summary>
              <span class="game-modal__chapter-number">{{ chapter.number }}</span>
              <span class="game-modal__chapter-title">{{ chapter.title }}</span>
              <span class="game-modal__chapter-count">{{ chapter.nodeCount }} nós</span>
              <span class="game-modal__chapter-chevron" aria-hidden="true"></span>
            </summary>
            <ol>
              <li v-for="entry in chapter.entries" :key="entry.id" class="game-modal__event">
                <div class="game-modal__event-heading">
                  <div>
                    <span class="game-modal__event-node">{{ entry.nodeId }}</span>
                    <h5>{{ entry.label }}</h5>
                  </div>
                  <span class="game-modal__event-type">
                    {{ entry.entryType === 'decision' ? `${entry.cost} créditos` : entry.entryType === 'drought' ? 'Evento' : 'Efeito diferido' }}
                  </span>
                </div>
                <div v-if="changedMetrics(entry).length" class="game-modal__changes">
                  <span v-for="metric in changedMetrics(entry)" :key="metric.key" class="game-modal__change">
                    <span>{{ metric.label }}</span>
                    <strong>{{ entry.before[metric.key] }} → {{ entry.after[metric.key] }}{{ metric.suffix }}</strong>
                  </span>
                </div>
              </li>
            </ol>
          </details>
        </section>
      </section>
    </div>
  </div>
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
      historyError: '',
      selectedGame: null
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

    hasIncompleteGame() {
      return this.gameStore.currentGameId !== null && !this.gameStore.completed
    },

    canContinueSavedGame() {
      return this.hasIncompleteGame
    },

    finalState() {
      if (!this.selectedGame?.entries.length) return null
      return this.selectedGame.entries.at(-1).after
    },

    finalMetrics() {
      return [
        { key: 'budget', label: 'Orçamento', suffix: ' cr.' },
        { key: 'fireRisk', label: 'Risco de incêndio', suffix: '%' },
        { key: 'biodiversity', label: 'Biodiversidade', suffix: '%' },
        { key: 'communityTrust', label: 'Confiança', suffix: '%' },
        { key: 'resilience', label: 'Resiliência', suffix: '%' }
      ]
    },

    selectedGameChapters() {
      if (!this.selectedGame) return []

      const chapters = [
        { number: 1, title: 'Decidir antes do verão', entries: [], nodeIds: new Set() },
        { number: 2, title: 'A comunidade em alerta', entries: [], nodeIds: new Set() },
        { number: 3, title: 'O teste da seca', entries: [], nodeIds: new Set() }
      ]

      for (const entry of this.selectedGame.entries) {
        const nodeNumber = Number(entry.nodeId?.replace('NO_', ''))
        const chapter = nodeNumber <= 2 ? 1 : nodeNumber <= 4 ? 2 : 3
        chapters[chapter - 1].entries.push(entry)
        chapters[chapter - 1].nodeIds.add(entry.nodeId)
      }

      return chapters
        .filter(chapter => chapter.entries.length > 0)
        .map(({ nodeIds, ...chapter }) => ({ ...chapter, nodeCount: nodeIds.size }))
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
            ending: null,
            createdAt: entry.createdAt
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
    window.addEventListener('keydown', this.handleEscape)
  },

  beforeUnmount() {
    window.removeEventListener('keydown', this.handleEscape)
  },

  methods: {
    formatDate(value) {
      if (!value) return 'Data desconhecida'
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return 'Data desconhecida'
      return new Intl.DateTimeFormat('pt-PT', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date)
    },

    decisionCount(game) {
      return game.entries.filter(entry => entry.entryType === 'decision').length
    },

    changedMetrics(entry) {
      const metrics = [
        { key: 'budget', label: 'Orçamento', suffix: ' cr.' },
        { key: 'fireRisk', label: 'Risco', suffix: '%' },
        { key: 'biodiversity', label: 'Biodiversidade', suffix: '%' },
        { key: 'communityTrust', label: 'Confiança', suffix: '%' },
        { key: 'resilience', label: 'Resiliência', suffix: '%' }
      ]
      return metrics.filter(metric =>
        entry.before?.[metric.key] !== entry.after?.[metric.key]
      )
    },

    canContinueGame(game) {
      return !game.completed &&
        game.gameId === this.gameStore.currentGameId &&
        !this.gameStore.completed
    },

    openGameDetails(game) {
      this.selectedGame = game
    },

    closeGameDetails() {
      this.selectedGame = null
    },

    handleEscape(event) {
      if (event.key === 'Escape') this.closeGameDetails()
    },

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
      if (this.hasIncompleteGame || this.gameStore.pendingHistory.length > 0) return
      this.gameStore.resetGame()
      this.gameStore.startGame(this.authStore.user?.id || null)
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
