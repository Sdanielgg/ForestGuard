import { defineStore } from 'pinia'
import * as api from '../api/api'

const GAME_API_BASE_URL = 'http://localhost:3000'

const STORAGE_KEY = 'forestguard_save_v1'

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
    dashboardViews: 0,
    historyViews: 0,
    quizAnswers: [],
    completed: false,
    ending: null
  }),

  getters: {
    getCurrentNode() {
      return this.nodes.find(node => node.id === this.currentNode)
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
        (entry) => entry.type === 'decision' && entry.nodeId === nodeId
      )
    },

    canAffordChoice: (state) => (cost = 0) => {
      return state.budget >= (cost || 0)
    },

    hasBadge: (state) => (badgeId) => {
      return state.unlockedBadges.includes(badgeId)
    },

    progressPercentage(state) {
      const answeredCount = state.decisionHistory.filter(
        (entry) => entry.type === 'decision'
      ).length
      return Math.round((answeredCount / 6) * 100)
    },

    quizScore(state) {
      return state.quizAnswers.filter((item) => item.isCorrect).length
    }
  },

  actions: {
    async fetchNodes() {
      const data = await api.get(GAME_API_BASE_URL, 'nodes')
      this.nodes = data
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
      this.userPoints += amount
      this.checkLevelUp()
    },

    checkLevelUp() {
      if (this.userPoints >= 40) {
        this.currentLevel = 3
      } else if (this.userPoints >= 20) {
        this.currentLevel = 2
      } else {
        this.currentLevel = 1
      }
    },

    updateBudget(delta) {
      this.budget = Math.max(0, this.budget + delta)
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
      }
    },

    evaluateBadges() {
      if (this.fireRisk <= 30) {
        this.unlockBadge('prevenir_e_proteger')
      }
      if (this.communityTrust >= 70) {
        this.unlockBadge('voz_da_comunidade')
      }
    },

    setPreventionPlan(planId) {
      this.preventionPlan = planId
    },

    recordNodeVisit(nodeId) {
      if (!this.visitedNodes.includes(nodeId)) {
        this.visitedNodes.push(nodeId)
      }
    },

    recordDecision(record) {
      this.decisionHistory.push(record)
    },

    applyDelayedEffects() {
      if (this.delayedEffectApplied) return

      const before = {
        budget: this.budget,
        fireRisk: this.fireRisk,
        biodiversity: this.biodiversity,
        communityTrust: this.communityTrust,
        resilience: this.resilience
      }

      // Seca na entrada do NO_05 (+20 fireRisk)
      this.updateFireRisk(20)

      // Efeito diferido conforme o plano escolhido no NO_01
      if (this.preventionPlan === 'mosaic') {
        this.updateFireRisk(-15)
        this.updateResilience(10)
      } else if (this.preventionPlan === 'delay') {
        this.updateFireRisk(10)
      }
      // 'intensive_clearing' não tem efeito adicional

      this.delayedEffectApplied = true
      this.evaluateBadges()

      this.recordDecision({
        type: 'delayed_event',
        nodeId: 'NO_05',
        plan: this.preventionPlan,
        before,
        after: {
          budget: this.budget,
          fireRisk: this.fireRisk,
          biodiversity: this.biodiversity,
          communityTrust: this.communityTrust,
          resilience: this.resilience
        }
      })
    },

    goToNode(nodeId) {
      this.currentNode = nodeId
      this.recordNodeVisit(nodeId)
      if (nodeId === 'NO_05' && !this.delayedEffectApplied) {
        this.applyDelayedEffects()
      }
      this.saveGame()
    },

    chooseOption(nodeId, choice) {
      if (!choice || this.isNodeAnswered(nodeId)) return false

      const cost = choice.cost || 0
      if (!this.canAffordChoice(cost)) return false

      const before = {
        budget: this.budget,
        fireRisk: this.fireRisk,
        biodiversity: this.biodiversity,
        communityTrust: this.communityTrust,
        resilience: this.resilience,
        userPoints: this.userPoints
      }

      this.updateBudget(-cost)

      const effects = choice.effects || {}
      if (typeof effects.fireRisk === 'number') this.updateFireRisk(effects.fireRisk)
      if (typeof effects.biodiversity === 'number') this.updateBiodiversity(effects.biodiversity)
      if (typeof effects.communityTrust === 'number') this.updateCommunityTrust(effects.communityTrust)
      if (typeof effects.resilience === 'number') this.updateResilience(effects.resilience)

      if (nodeId === 'NO_01' && choice.planId) {
        this.setPreventionPlan(choice.planId)
      }

      this.addPoints(10)
      this.evaluateBadges()

      this.recordDecision({
        type: 'decision',
        nodeId,
        choiceId: choice.id,
        label: choice.label,
        cost,
        before,
        after: {
          budget: this.budget,
          fireRisk: this.fireRisk,
          biodiversity: this.biodiversity,
          communityTrust: this.communityTrust,
          resilience: this.resilience,
          userPoints: this.userPoints
        }
      })

      this.saveGame()
      return true
    },

    openDashboard() {
      this.dashboardViews += 1
      this.saveGame()
    },

    openHistory() {
      this.historyViews += 1
      this.saveGame()
    },

    answerQuestion(questionId, answerId, isCorrect = false) {
      const existingIndex = this.quizAnswers.findIndex(
        (item) => item.questionId === questionId
      )
      const answerRecord = { questionId, answerId, isCorrect }

      if (existingIndex !== -1) {
        this.quizAnswers[existingIndex] = answerRecord
      } else {
        this.quizAnswers.push(answerRecord)
      }

      this.saveGame()
    },

    calculateEnding() {
      if (this.fireRisk >= 70 || this.resilience < 30) {
        this.ending = 'Serra em risco'
      } else if (
        this.fireRisk <= 40 &&
        this.biodiversity >= 50 &&
        this.communityTrust >= 50 &&
        this.resilience >= 50
      ) {
        this.ending = 'Serra preparada'
      } else {
        this.ending = 'Equilíbrio frágil'
      }
      return this.ending
    },

    finishGame() {
      this.calculateEnding()
      this.completed = true
      this.saveGame()
    },

    saveGame() {
      try {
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
          dashboardViews: this.dashboardViews,
          historyViews: this.historyViews,
          quizAnswers: this.quizAnswers,
          completed: this.completed,
          ending: this.ending
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
      } catch (error) {
        console.error('Erro ao guardar o jogo no localStorage:', error)
      }
    },

    loadGame() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (!raw) return
        const saved = JSON.parse(raw)
        this.$patch(saved)
        this.checkLevelUp()
      } catch (error) {
        console.error('Erro ao carregar o jogo do localStorage:', error)
      }
    },

    resetGame() {
      try {
        localStorage.removeItem(STORAGE_KEY)
      } catch (error) {
        console.error('Erro ao limpar o localStorage:', error)
      }
      this.$reset()
    }
  }
})