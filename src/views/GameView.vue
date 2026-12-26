<template>
  <main v-if="node">
    <h2>{{ gameStore.currentChapter.title }}</h2>
    <button
      type="button"
      :disabled="isSaving || pendingHistory.length > 0"
      @click="pauseGame"
    >
      Parar partida
    </button>

    <Dashboard />

    <h2>{{ node.title }}</h2>
    <p>{{ node.text }}</p>

    <p v-if="historyNotice" role="status">{{ historyNotice }}</p>
    <p v-if="historyError" role="alert">
      {{ historyError }}
      <button type="button" :disabled="isSaving" @click="retryPendingHistory">
        {{ isSaving ? 'A guardar...' : 'Tentar guardar novamente' }}
      </button>
    </p>

    <div v-for="choice in node.choices" :key="choice.id">
      <button
        @click="selectChoice(choice)"
        :disabled="isSaving || pendingHistory.length > 0 || !gameStore.canAffordChoice(choice.cost)"
      >
        {{ choice.label }} — {{ choice.cost }} créditos
      </button>
    </div>
  </main>

  <p v-else>A carregar...</p>
</template>

<script>
import { postGameDecision } from '../api/api'
import Dashboard from '../components/Dashboard.vue'
import { useAuthStore } from '../stores/authStore'
import { useGameStore } from '../stores/gameStore'

const API_BASE_URL = 'http://localhost:3000'

export default {
  components: {
    Dashboard
  },

  data() {
    return {
      historyNotice: '',
      historyError: '',
      pendingHistory: [],
      pendingContinuation: null,
      isSaving: false
    }
  },

  computed: {
    authStore() {
      return useAuthStore()
    },

    gameStore() {
      return useGameStore()
    },

    isRunLinkedToUser() {
      return this.authStore.isAuthenticated &&
        this.gameStore.currentGameUserId === this.authStore.user.id
    },

    node() {
      return this.gameStore.getCurrentNode
    }
  },

  async created() {
    this.gameStore.loadGame()
    this.gameStore.startGame(this.authStore.user?.id || null)
    this.gameStore.resumeGame()
    await this.gameStore.fetchNodes()
  },

  methods: {
    pauseGame() {
      this.gameStore.pauseGame()
      this.$router.push('/')
    },

    async selectChoice(choice) {
      if (this.isSaving || this.pendingHistory.length > 0) return
      if (!this.gameStore.chooseOption(this.node.id, choice)) return

      const continuation = {
        nextNode: this.node.nextNode,
        isFinal: !this.node.nextNode
      }

      if (continuation.isFinal) {
        this.gameStore.finishGame()
      }

      if (!this.isRunLinkedToUser) {
        this.historyNotice = this.authStore.isAuthenticated
          ? 'Esta partida não está associada à conta atual; inicia uma nova partida para guardar o histórico.'
          : 'Esta partida não está associada a uma conta. Inicia sessão e começa uma nova partida para guardar as decisões.'
        await this.continueGame(continuation)
        return
      }

      this.historyNotice = ''
      this.historyError = ''
      this.pendingContinuation = continuation
      const record = this.gameStore.decisionHistory[this.gameStore.decisionHistory.length - 1]
      this.pendingHistory.push(this.createHistoryEntry(record))
      await this.retryPendingHistory()
    },

    createHistoryEntry(record) {
      return {
        userId: this.gameStore.currentGameUserId,
        gameId: this.gameStore.currentGameId,
        entryType: record.type,
        nodeId: record.nodeId,
        sourceNodeId: record.type === 'delayed_event' ? 'NO_01' : null,
        plan: record.plan || null,
        choiceId: record.choiceId || null,
        label: record.label || 'Seca e efeito do plano escolhido',
        cost: record.cost || 0,
        before: record.before,
        after: record.after,
        points: this.gameStore.userPoints,
        playerLevel: this.gameStore.levelLabel,
        ending: this.gameStore.ending,
        completed: this.gameStore.completed,
        createdAt: new Date().toISOString()
      }
    },

    async retryPendingHistory() {
      if (this.isSaving) return
      this.isSaving = true

      while (this.pendingHistory.length > 0) {
        try {
          await postGameDecision(API_BASE_URL, this.pendingHistory[0])
          this.pendingHistory.shift()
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
      await this.continueAfterSave()
    },

    async continueAfterSave() {
      if (!this.pendingContinuation) return
      const continuation = this.pendingContinuation
      this.pendingContinuation = null

      if (continuation.isFinal) {
        await this.$router.push('/quiz')
        return
      }

      const historyLength = this.gameStore.decisionHistory.length
      this.gameStore.goToNode(continuation.nextNode)
      const newEvents = this.gameStore.decisionHistory.slice(historyLength)

      for (const event of newEvents) {
        if (event.type !== 'delayed_event' || !this.isRunLinkedToUser) continue
        this.pendingHistory.push(this.createHistoryEntry(event))
        await this.retryPendingHistory()
        if (this.pendingHistory.length > 0) return
      }
    },

    async continueGame(continuation) {
      if (continuation.isFinal) {
        await this.$router.push('/quiz')
      } else {
        this.gameStore.goToNode(continuation.nextNode)
      }
    }
  }
}
</script>