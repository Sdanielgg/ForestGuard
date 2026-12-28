import { defineStore } from 'pinia'
import * as api from '../api/api'
import { useAuthStore } from './authStore'

const GAME_API_BASE_URL = 'http://localhost:3000'
const STORAGE_KEY = 'forestguard_save_v1'
const TOTAL_DECISIONS = 6
const TOTAL_QUESTIONS = 3

function storageKey(userId) {
  return userId ? STORAGE_KEY + ':' + userId : STORAGE_KEY
}

// As versões anteriores guardavam todas as partidas na mesma chave.
function migrateLegacySave() {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return
  let saved
  try {
    saved = JSON.parse(raw)
  } catch {
    return
  }
  if (typeof saved?.currentGameUserId !== 'string' || !saved.currentGameUserId) return
  const key = storageKey(saved.currentGameUserId)
  if (!localStorage.getItem(key)) localStorage.setItem(key, raw)
  localStorage.removeItem(STORAGE_KEY)
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value))
}

export const useGameStore = defineStore('game', {
  state: () => ({
    nodes: [],
    quiz: [],
    userPoints: 0,
    budget: 100,
    fireRisk: 55,
    biodiversity: 60,
    communityTrust: 50,
    resilience: 40,
    currentNode: 'NO_01',
    currentGameId: null,
    currentGameUserId: null,
    paused: false,
    currentLevel: 1,
    preventionPlan: null,
    delayedEffectApplied: false,
    unlockedBadges: [],
    visitedNodes: ['NO_01'],
    decisionHistory: [],
    pendingHistory: [],
    causalLinks: [],
    dashboardViews: 0,
    historyViews: 0,
    quizAnswers: [],
    quizIndex: 0,
    completed: false,
    ending: null
  }),

  getters: {
    getCurrentNode(state) {
      return state.nodes.find(node => node.id === state.currentNode)
    },

    levelLabel(state) {
      if (state.userPoints >= 40) return 'Guardião'
      if (state.userPoints >= 20) return 'Gestor'
      return 'Vigilante'
    },

    currentChapter(state) {
      if (state.currentNode === 'NO_01' || state.currentNode === 'NO_02') {
        return { number: 1, title: 'Decidir Antes do Verão' }
      }
      if (state.currentNode === 'NO_03' || state.currentNode === 'NO_04') {
        return { number: 2, title: 'A Comunidade em Alerta' }
      }
      return { number: 3, title: 'O Teste da Seca' }
    },

    isNodeAnswered: (state) => (nodeId) => {
      return state.decisionHistory.some(
        entry => entry.type === 'decision' && entry.nodeId === nodeId
      )
    },

    canAffordChoice: (state) => (cost) => {
      return Number.isFinite(cost) && cost >= 0 && state.budget >= cost
    },

    hasBadge: (state) => (badgeId) => state.unlockedBadges.includes(badgeId),

    progressPercentage(state) {
      const count = state.decisionHistory.filter(entry => entry.type === 'decision').length
      return Math.round((count / TOTAL_DECISIONS) * 100)
    },

    quizScore(state) {
      return state.quizAnswers.filter(answer => answer.isCorrect).length
    },

    quizFinished(state) {
      return state.quizIndex >= TOTAL_QUESTIONS
    }
  },

  actions: {
    async fetchNodes() {
      this.nodes = await api.get(GAME_API_BASE_URL, 'nodes')
    },

    async fetchQuiz() {
      const data = await api.get(GAME_API_BASE_URL, 'quiz')
      this.quiz = data
    },

    startGame(userId = null) {
      if (this.currentGameId) return
      this.currentGameId = crypto.randomUUID()
      this.currentGameUserId = userId
      this.saveGame()
    },

    pauseGame() {
      this.paused = true
      this.saveGame()
    },

    resumeGame() {
      this.paused = false
      this.saveGame()
    },

    addPoints(amount) {
      this.userPoints = Math.min(60, this.userPoints + amount)
      this.checkLevelUp()
    },

    checkLevelUp() {
      if (this.userPoints >= 40) this.currentLevel = 3
      else if (this.userPoints >= 20) this.currentLevel = 2
      else this.currentLevel = 1
    },

    updateBudget(delta) {
      this.budget = clamp(this.budget + delta)
    },

    updateFireRisk(delta) {
      this.fireRisk = clamp(this.fireRisk + delta)
    },

    updateBiodiversity(delta) {
      this.biodiversity = clamp(this.biodiversity + delta)
    },

    updateCommunityTrust(delta) {
      this.communityTrust = clamp(this.communityTrust + delta)
    },

    updateResilience(delta) {
      this.resilience = clamp(this.resilience + delta)
    },

    unlockBadge(badgeId) {
      if (!this.unlockedBadges.includes(badgeId)) {
        this.unlockedBadges.push(badgeId)
        const authStore = useAuthStore()
        if (authStore.isAuthenticated) {
          void authStore.addBadge(badgeId)
        }
      }
    },

    evaluateBadges() {
      if (this.fireRisk <= 30) this.unlockBadge('prevenir_e_proteger')
      if (this.communityTrust >= 70) this.unlockBadge('voz_da_comunidade')
    },

    setPreventionPlan(planId) {
      this.preventionPlan = planId
    },

    snapshot() {
      return {
        budget: this.budget,
        fireRisk: this.fireRisk,
        biodiversity: this.biodiversity,
        communityTrust: this.communityTrust,
        resilience: this.resilience,
        userPoints: this.userPoints
      }
    },

    recordNodeVisit(nodeId) {
      if (!this.visitedNodes.includes(nodeId)) this.visitedNodes.push(nodeId)
    },

    recordDecision(record) {
      this.decisionHistory.push(record)
      if (!this.currentGameUserId || !this.currentGameId) return

      const finalDecision = record.type === 'decision' && record.nodeId === 'NO_06'
      this.pendingHistory.push({
        eventId: this.currentGameId + '_' + record.id,
        userId: this.currentGameUserId,
        gameId: this.currentGameId,
        entryType: record.type,
        nodeId: record.nodeId,
        sourceNodeId: record.type === 'delayed_effect' ? 'NO_01' : null,
        plan: record.plan || null,
        choiceId: record.choiceId || null,
        label: record.label,
        cost: record.cost || 0,
        before: record.before,
        after: record.after,
        points: record.after.userPoints,
        playerLevel: this.levelLabel,
        ending: finalDecision ? this.ending : null,
        completed: finalDecision,
        createdAt: new Date().toISOString()
      })
    },

    applyDelayedEffects() {
      if (this.delayedEffectApplied || this.currentNode !== 'NO_05') return

      const beforeDrought = this.snapshot()
      this.updateFireRisk(20)
      const afterDrought = this.snapshot()
      this.recordDecision({
        id: 'drought_NO_05',
        type: 'drought',
        nodeId: 'NO_05',
        label: 'Chegada da seca',
        before: beforeDrought,
        after: afterDrought
      })

      if (this.preventionPlan === 'mosaic') {
        this.updateFireRisk(-15)
        this.updateResilience(10)
      } else if (this.preventionPlan === 'delay') {
        this.updateFireRisk(10)
      }

      this.recordDecision({
        id: 'plan_effect_NO_05',
        type: 'delayed_effect',
        nodeId: 'NO_05',
        plan: this.preventionPlan,
        label: 'Efeito diferido do plano inicial',
        before: afterDrought,
        after: this.snapshot()
      })
      this.delayedEffectApplied = true
      this.evaluateBadges()
    },

    goToNode(nodeId) {
      const node = this.getCurrentNode
      if (!node || !node.nextNode || !this.isNodeAnswered(node.id) || node.nextNode !== nodeId ||
          !this.nodes.some(item => item.id === nodeId)) return false

      this.currentNode = nodeId
      this.recordNodeVisit(nodeId)
      if (nodeId === 'NO_05') this.applyDelayedEffects()
      this.saveGame()
      return true
    },

    chooseOption(nodeId, choiceId) {
      const node = this.getCurrentNode
      if (this.completed || !node || node.id !== nodeId || this.isNodeAnswered(nodeId)) return false

      // Os custos e efeitos vêm sempre da opção original do json-server.
      const choice = node.choices.find(item => item.id === choiceId)
      if (!choice || !this.canAffordChoice(choice.cost)) return false

      const before = this.snapshot()
      this.updateBudget(-choice.cost)
      const effects = choice.effects || {}
      if (Number.isFinite(effects.fireRisk)) this.updateFireRisk(effects.fireRisk)
      if (Number.isFinite(effects.biodiversity)) this.updateBiodiversity(effects.biodiversity)
      if (Number.isFinite(effects.communityTrust)) this.updateCommunityTrust(effects.communityTrust)
      if (Number.isFinite(effects.resilience)) this.updateResilience(effects.resilience)

      if (nodeId === 'NO_01') this.setPreventionPlan(choice.planId)
      this.addPoints(10)
      this.evaluateBadges()
      if (nodeId === 'NO_06') this.calculateEnding()
      this.recordDecision({
        id: `decision_${nodeId}`,
        type: 'decision',
        nodeId,
        choiceId: choice.id,
        label: choice.label,
        cost: choice.cost,
        before,
        after: this.snapshot()
      })
      this.saveGame()
      return true
    },

    linkCauseDecision(currentEventId, sourceNodeId) {
      const eventIndex = this.decisionHistory.findIndex(entry => entry.id === currentEventId)
      const sourceIndex = this.decisionHistory.findIndex(
        entry => entry.type === 'decision' && entry.nodeId === sourceNodeId
      )
      const event = this.decisionHistory[eventIndex]
      if (!event || event.type !== 'delayed_effect' || sourceIndex < 0 || sourceIndex >= eventIndex) {
        return false
      }

      const link = { currentEventId, sourceNodeId, isCorrect: sourceNodeId === 'NO_01' }
      const index = this.causalLinks.findIndex(item => item.currentEventId === currentEventId)
      if (index === -1) this.causalLinks.push(link)
      else this.causalLinks[index] = link
      this.saveGame()
      return link.isCorrect
    },

    openDashboard() {
      this.dashboardViews += 1
      this.saveGame()
    },

    openHistory() {
      this.historyViews += 1
      this.saveGame()
    },

    answerQuestion(questionId, answerId) {
      const question = this.quiz[this.quizIndex]
      if (!this.completed || !question || question.id !== questionId ||
          this.quizAnswers.some(answer => answer.questionId === questionId) ||
          !question.answers.some(answer => answer.id === answerId)) return false

      this.quizAnswers.push({
        questionId,
        answerId,
        isCorrect: answerId === question.correctAnswer
      })
      this.saveGame()
      return true
    },

    advanceQuiz() {
      const question = this.quiz[this.quizIndex]
      if (!question || !this.quizAnswers.some(answer => answer.questionId === question.id)) return false
      this.quizIndex += 1
      this.saveGame()
      return true
    },

    calculateEnding() {
      if (this.fireRisk >= 70 || this.resilience < 30) {
        this.ending = 'Serra em risco'
      } else if (this.fireRisk <= 40 && this.biodiversity >= 50 &&
                 this.communityTrust >= 50 && this.resilience >= 50) {
        this.ending = 'Serra preparada'
      } else {
        this.ending = 'Equilíbrio frágil'
      }
      return this.ending
    },

    finishGame() {
      const count = this.decisionHistory.filter(entry => entry.type === 'decision').length
      if (this.currentNode !== 'NO_06' || count !== TOTAL_DECISIONS || !this.isNodeAnswered('NO_06')) {
        return false
      }
      this.calculateEnding()
      this.completed = true
      this.saveGame()
      return true
    },

    saveGame() {
      try {
        const userId = useAuthStore().user?.id || null
        if (this.currentGameUserId !== userId) return
        migrateLegacySave()
        const payload = {
          userPoints: this.userPoints,
          budget: this.budget,
          fireRisk: this.fireRisk,
          biodiversity: this.biodiversity,
          communityTrust: this.communityTrust,
          resilience: this.resilience,
          currentNode: this.currentNode,
          currentGameId: this.currentGameId,
          currentGameUserId: this.currentGameUserId,
          paused: this.paused,
          currentLevel: this.currentLevel,
          preventionPlan: this.preventionPlan,
          delayedEffectApplied: this.delayedEffectApplied,
          unlockedBadges: this.unlockedBadges,
          visitedNodes: this.visitedNodes,
          decisionHistory: this.decisionHistory,
          pendingHistory: this.pendingHistory,
          causalLinks: this.causalLinks,
          dashboardViews: this.dashboardViews,
          historyViews: this.historyViews,
          quizAnswers: this.quizAnswers,
          quizIndex: this.quizIndex,
          completed: this.completed,
          ending: this.ending
        }
        localStorage.setItem(storageKey(userId), JSON.stringify(payload))
      } catch (error) {
        console.error('Erro ao guardar o jogo no localStorage:', error)
      }
    },

    loadGame() {
      try {
        const userId = useAuthStore().user?.id || null
        migrateLegacySave()
        const raw = localStorage.getItem(storageKey(userId))
        this.$reset()
        if (!raw) return false
        const saved = JSON.parse(raw)
        if (!saved || typeof saved !== 'object' || Array.isArray(saved) ||
            (saved.currentGameUserId || null) !== userId) return false

        saved.causalLinks = saved.causalLinks || []
        saved.pendingHistory = saved.pendingHistory || []
        // As gravações antigas avançavam logo para a pergunta seguinte.
        if (saved.quizIndex === undefined) saved.quizIndex = (saved.quizAnswers || []).length

        // Converter o antigo registo combinado sem aplicar os efeitos uma segunda vez.
        saved.decisionHistory = (saved.decisionHistory || []).flatMap(entry => {
          if (entry.type !== 'delayed_event' || !entry.before || !entry.after) return [entry]
          const afterDrought = {
            ...entry.before,
            fireRisk: clamp(entry.before.fireRisk + 20)
          }
          return [
            { id: 'drought_NO_05', type: 'drought', nodeId: 'NO_05', label: 'Chegada da seca', before: entry.before, after: afterDrought },
            { id: 'plan_effect_NO_05', type: 'delayed_effect', nodeId: 'NO_05', label: 'Efeito diferido do plano inicial', plan: entry.plan, before: afterDrought, after: entry.after }
          ]
        })

        this.$patch(saved)
        const authStore = useAuthStore()
        if (authStore.isAuthenticated) {
          this.unlockedBadges = [...new Set([
            ...this.unlockedBadges,
            ...authStore.user.badges
          ])]
        }
        this.checkLevelUp()
        return true
      } catch (error) {
        console.error('Erro ao carregar o jogo do localStorage:', error)
        this.$reset()
        return false
      }
    },

    resetGame() {
      try {
        migrateLegacySave()
        localStorage.removeItem(storageKey(useAuthStore().user?.id || null))
      } catch (error) {
        console.error('Erro ao limpar o localStorage:', error)
      }
      this.$reset()
    }
  }
})
