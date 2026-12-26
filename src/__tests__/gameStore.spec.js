import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useGameStore } from '../stores/gameStore'
import data from '../../db.json'

const rules = [
  ['NO_01', 'A', 25, { fireRisk: -20, biodiversity: -10, communityTrust: 5 }],
  ['NO_01', 'B', 35, { fireRisk: -10, biodiversity: 5, resilience: 10 }],
  ['NO_01', 'C', 0, { fireRisk: 5, communityTrust: -5 }],
  ['NO_02', 'A', 20, { fireRisk: -15, biodiversity: -5, communityTrust: 5 }],
  ['NO_02', 'B', 15, { fireRisk: -10, communityTrust: 5, resilience: 5 }],
  ['NO_02', 'C', 0, { fireRisk: 5 }],
  ['NO_03', 'A', 20, { fireRisk: -12, biodiversity: -5, communityTrust: 15 }],
  ['NO_03', 'B', 10, { fireRisk: -5, communityTrust: 10 }],
  ['NO_03', 'C', 0, { fireRisk: 5, communityTrust: -5 }],
  ['NO_04', 'A', 20, { biodiversity: 15, resilience: 10 }],
  ['NO_04', 'B', 10, { fireRisk: -5, communityTrust: 5 }],
  ['NO_04', 'C', 0, { biodiversity: -5, communityTrust: -5, resilience: -5 }],
  ['NO_05', 'A', 20, { fireRisk: -12, communityTrust: 5, resilience: 5 }],
  ['NO_05', 'B', 10, { fireRisk: -8, communityTrust: 10 }],
  ['NO_05', 'C', 0, { fireRisk: 8, resilience: -5 }],
  ['NO_06', 'A', 20, { fireRisk: -15, communityTrust: 10 }],
  ['NO_06', 'B', 10, { fireRisk: -8, biodiversity: 5, resilience: 5 }],
  ['NO_06', 'C', 0, { fireRisk: 5, communityTrust: -5 }]
]

function prepareStore() {
  const store = useGameStore()
  store.nodes = structuredClone(data.nodes)
  store.quiz = structuredClone(data.quiz)
  return store
}

function play(store, choices) {
  for (const choiceId of choices) {
    const node = store.getCurrentNode
    expect(store.chooseOption(node.id, choiceId)).toBe(true)
    if (node.nextNode) expect(store.goToNode(node.nextNode)).toBe(true)
  }
}

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('regras das decisões', () => {
  it.each(rules)('%s opção %s aplica o custo e os efeitos do GDD', (nodeId, id, cost, effects) => {
    const store = prepareStore()
    store.currentNode = nodeId
    const choice = store.getCurrentNode.choices.find(item => item.id === id)
    expect(choice.cost).toBe(cost)
    expect(choice.effects).toEqual(effects)

    const before = store.snapshot()
    expect(store.chooseOption(nodeId, id)).toBe(true)
    expect(store.budget).toBe(before.budget - cost)
    for (const key of ['fireRisk', 'biodiversity', 'communityTrust', 'resilience']) {
      expect(store[key]).toBe(before[key] + (effects[key] || 0))
    }
    expect(store.userPoints).toBe(10)
    expect(store.decisionHistory[0].before).toEqual(before)
    expect(store.decisionHistory[0].after).toEqual(store.snapshot())
  })

  it('valida o nó, a opção, o orçamento e decisões duplicadas', () => {
    const store = prepareStore()
    store.budget = 24
    expect(store.chooseOption('NO_02', 'A')).toBe(false)
    expect(store.chooseOption('NO_01', 'inexistente')).toBe(false)
    expect(store.chooseOption('NO_01', { id: 'A', cost: 0 })).toBe(false)
    expect(store.chooseOption('NO_01', 'A')).toBe(false)
    expect(store.goToNode('NO_02')).toBe(false)
    expect(store.finishGame()).toBe(false)
    expect(store.budget).toBe(24)
    expect(store.userPoints).toBe(0)
    expect(store.chooseOption('NO_01', 'C')).toBe(true)
    expect(store.chooseOption('NO_01', 'C')).toBe(false)
    expect(store.userPoints).toBe(10)
    expect(store.decisionHistory).toHaveLength(1)
  })

  it('limita os indicadores entre 0 e 100', () => {
    const store = prepareStore()
    store.updateFireRisk(1000)
    store.updateBiodiversity(-1000)
    store.updateCommunityTrust(1000)
    store.updateResilience(-1000)
    expect([store.fireRisk, store.biodiversity, store.communityTrust, store.resilience]).toEqual([100, 0, 100, 0])
  })

  it('permite gastar o orçamento exato e continuar com uma opção gratuita', () => {
    const store = prepareStore()
    store.budget = 25
    expect(store.chooseOption('NO_01', 'A')).toBe(true)
    expect(store.budget).toBe(0)
    expect(store.goToNode('NO_02')).toBe(true)
    expect(store.chooseOption('NO_02', 'C')).toBe(true)
    expect(store.budget).toBe(0)
  })

  it('aplica os níveis e as insígnias nos limites e conserva as conquistas', () => {
    const store = prepareStore()
    store.addPoints(19)
    expect([store.currentLevel, store.levelLabel]).toEqual([1, 'Vigilante'])
    store.addPoints(1)
    expect([store.currentLevel, store.levelLabel]).toEqual([2, 'Gestor'])
    store.addPoints(19)
    expect(store.levelLabel).toBe('Gestor')
    store.addPoints(1)
    expect([store.currentLevel, store.levelLabel]).toEqual([3, 'Guardião'])

    store.fireRisk = 31
    store.communityTrust = 69
    store.evaluateBadges()
    expect(store.unlockedBadges).toEqual([])
    store.fireRisk = 30
    store.communityTrust = 70
    store.evaluateBadges()
    store.fireRisk = 80
    store.communityTrust = 40
    store.evaluateBadges()
    expect(store.unlockedBadges).toEqual(['prevenir_e_proteger', 'voz_da_comunidade'])
  })
})

describe('seca e histórico causal', () => {
  it.each([
    ['A', 0, 0],
    ['B', -15, 10],
    ['C', 10, 0]
  ])('regista a seca e o efeito do plano %s uma só vez', (plan, riskDelta, resilienceDelta) => {
    const store = prepareStore()
    play(store, [plan, 'C', 'C', 'C'])
    const drought = store.decisionHistory.find(entry => entry.type === 'drought')
    const delayed = store.decisionHistory.find(entry => entry.type === 'delayed_effect')
    expect(drought.after.fireRisk).toBe(Math.min(100, drought.before.fireRisk + 20))
    expect(delayed.before).toEqual(drought.after)
    expect(delayed.after.fireRisk).toBe(Math.max(0, Math.min(100, delayed.before.fireRisk + riskDelta)))
    expect(delayed.after.resilience).toBe(Math.min(100, delayed.before.resilience + resilienceDelta))
    expect(store.userPoints).toBe(40)

    const snapshot = store.snapshot()
    store.applyDelayedEffects()
    expect(store.goToNode('NO_05')).toBe(false)
    expect(store.snapshot()).toEqual(snapshot)
    expect(store.decisionHistory.filter(entry => entry.type === 'drought')).toHaveLength(1)
    expect(store.decisionHistory.filter(entry => entry.type === 'delayed_effect')).toHaveLength(1)
  })

  it('valida e guarda a associação ao NO_01', () => {
    const store = prepareStore()
    play(store, ['B', 'C', 'C', 'C'])
    expect(store.linkCauseDecision('drought_NO_05', 'NO_01')).toBe(false)
    expect(store.linkCauseDecision('plan_effect_NO_05', 'NO_02')).toBe(false)
    expect(store.causalLinks[0].isCorrect).toBe(false)
    expect(store.linkCauseDecision('plan_effect_NO_05', 'NO_01')).toBe(true)
    expect(store.causalLinks).toHaveLength(1)

    setActivePinia(createPinia())
    const resumed = useGameStore()
    expect(resumed.loadGame()).toBe(true)
    expect(resumed.causalLinks).toEqual([
      { currentEventId: 'plan_effect_NO_05', sourceNodeId: 'NO_01', isCorrect: true }
    ])
    expect(resumed.currentNode).toBe('NO_05')
    expect(resumed.delayedEffectApplied).toBe(true)
  })

  it('recupera registos antigos sem voltar a aplicar os efeitos', () => {
    const before = { budget: 50, fireRisk: 90, biodiversity: 60, communityTrust: 50, resilience: 50 }
    const after = { ...before, fireRisk: 85, resilience: 60 }
    localStorage.setItem('forestguard_save_v1', JSON.stringify({
      currentNode: 'NO_05', preventionPlan: 'mosaic', delayedEffectApplied: true,
      fireRisk: 85, resilience: 60,
      decisionHistory: [{ type: 'delayed_event', nodeId: 'NO_05', plan: 'mosaic', before, after }]
    }))
    const store = prepareStore()
    expect(store.loadGame()).toBe(true)
    expect(store.decisionHistory.map(entry => entry.type)).toEqual(['drought', 'delayed_effect'])
    expect(store.decisionHistory[0].after.fireRisk).toBe(100)
    expect(store.decisionHistory[1].after).toEqual(after)
    store.applyDelayedEffects()
    expect(store.fireRisk).toBe(85)
    expect(store.resilience).toBe(60)
  })
})

describe('desfecho e quiz', () => {
  it.each([
    [{ fireRisk: 40, biodiversity: 50, communityTrust: 50, resilience: 50 }, 'Serra preparada'],
    [{ fireRisk: 41, biodiversity: 50, communityTrust: 50, resilience: 50 }, 'Equilíbrio frágil'],
    [{ fireRisk: 40, biodiversity: 49, communityTrust: 50, resilience: 50 }, 'Equilíbrio frágil'],
    [{ fireRisk: 40, biodiversity: 50, communityTrust: 49, resilience: 50 }, 'Equilíbrio frágil'],
    [{ fireRisk: 40, biodiversity: 50, communityTrust: 50, resilience: 49 }, 'Equilíbrio frágil'],
    [{ fireRisk: 69, biodiversity: 80, communityTrust: 80, resilience: 30 }, 'Equilíbrio frágil'],
    [{ fireRisk: 70, biodiversity: 80, communityTrust: 80, resilience: 80 }, 'Serra em risco'],
    [{ fireRisk: 40, biodiversity: 80, communityTrust: 80, resilience: 29 }, 'Serra em risco']
  ])('avalia corretamente os limiares %j', (values, ending) => {
    const store = prepareStore()
    store.$patch(values)
    expect(store.calculateEnding()).toBe(ending)
  })

  it.each([
    ['AAAABC', 'Serra preparada'],
    ['AAAACC', 'Equilíbrio frágil'],
    ['ACCACC', 'Serra em risco'],
    ['BAAACC', 'Serra preparada'],
    ['CAAACC', 'Serra em risco']
  ])('o percurso %s permite atingir %s com 60 pontos', (choices, ending) => {
    const store = prepareStore()
    play(store, choices)
    expect(store.finishGame()).toBe(true)
    expect(store.ending).toBe(ending)
    expect(store.userPoints).toBe(60)
    expect(store.levelLabel).toBe('Guardião')
    expect(store.budget).toBeGreaterThanOrEqual(0)
  })

  it('permite obter as duas insígnias numa partida completa', () => {
    const store = prepareStore()
    play(store, 'AAAABC')
    expect(store.hasBadge('prevenir_e_proteger')).toBe(true)
    expect(store.hasBadge('voz_da_comunidade')).toBe(true)
  })

  it('guarda as respostas e explicações do quiz sem atribuir pontos', () => {
    const store = prepareStore()
    play(store, 'AAAABC')
    store.finishGame()
    for (const question of data.quiz) {
      const answerId = question.id === 'Q_01' ? 'A' : question.correctAnswer
      expect(store.answerQuestion(question.id, answerId)).toBe(true)
      expect(store.answerQuestion(question.id, answerId)).toBe(false)
      expect(store.advanceQuiz()).toBe(true)
    }
    expect(store.quizFinished).toBe(true)
    expect(store.quizScore).toBe(2)
    expect(store.userPoints).toBe(60)
    expect(store.quizAnswers).toHaveLength(3)
  })

  it('reinicia a partida e limpa o estado guardado', () => {
    const store = prepareStore()
    play(store, 'AAAABC')
    store.finishGame()
    store.linkCauseDecision('plan_effect_NO_05', 'NO_01')
    store.openDashboard()
    store.openHistory()
    store.answerQuestion('Q_01', 'B')
    store.resetGame()
    expect(store.snapshot()).toEqual({
      budget: 100, fireRisk: 55, biodiversity: 60,
      communityTrust: 50, resilience: 40, userPoints: 0
    })
    expect(store.currentNode).toBe('NO_01')
    expect(store.delayedEffectApplied).toBe(false)
    expect(store.decisionHistory).toEqual([])
    expect(store.causalLinks).toEqual([])
    expect(store.unlockedBadges).toEqual([])
    expect(store.quizAnswers).toEqual([])
    expect([store.dashboardViews, store.historyViews]).toEqual([0, 0])
    expect(localStorage.getItem('forestguard_save_v1')).toBeNull()
  })
})
