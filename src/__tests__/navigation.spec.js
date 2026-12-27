import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '../App.vue'
import HomeView from '../views/HomeView.vue'
import GameView from '../views/GameView.vue'
import QuizView from '../views/QuizView.vue'
import ResultsView from '../views/ResultsView.vue'
import { useGameStore } from '../stores/gameStore'
import data from '../../db.json'

const routes = [
  { path: '/', component: HomeView },
  { path: '/game', component: GameView },
  { path: '/quiz', component: QuizView },
  { path: '/results', component: ResultsView }
]

async function openApp(path) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()
  const pinia = createPinia()
  const wrapper = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  return { wrapper, router, store: useGameStore(pinia) }
}

async function clickButton(wrapper, text) {
  const button = wrapper.findAll('button').find(item => item.text() === text)
  expect(button, `Botão não encontrado: ${text}`).toBeTruthy()
  await button.trigger('click')
  await flushPromises()
}

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn(async url => ({
    ok: true,
    json: async () => structuredClone(url.endsWith('/nodes') ? data.nodes : data.quiz)
  })))
})

afterEach(() => vi.unstubAllGlobals())

describe('navegação e retoma', () => {
  it('mantém o feedback e retoma o jogo e o quiz até aos resultados', async () => {
    let app = await openApp('/')
    await clickButton(app.wrapper, 'Nova partida')
    expect(app.router.currentRoute.value.path).toBe('/game')

    for (const [index, choiceId] of [...'AAAABC'].entries()) {
      const node = data.nodes[index]
      const choice = node.choices.find(item => item.id === choiceId)
      const choiceButton = app.wrapper.findAll('button')
        .find(item => item.attributes('aria-label') === `Escolher ${choice.label}`)
      expect(choiceButton, `Botão não encontrado: Escolher ${choice.label}`).toBeTruthy()
      await choiceButton.trigger('click')
      await flushPromises()
      expect(app.store.currentNode).toBe(node.id)
      expect(app.wrapper.text()).toContain('Resultado da decisão')
      expect(app.wrapper.text()).toContain('Pontos obtidos: 10')

      if (index === 0) {
        app.wrapper.unmount()
        app = await openApp('/game')
        expect(app.wrapper.text()).toContain('Orçamento: 100 → 75')
        expect(app.store.userPoints).toBe(10)
      }
      await clickButton(app.wrapper, 'Continuar')
    }

    expect(app.router.currentRoute.value.path).toBe('/quiz')
    expect(app.store.ending).toBe('Serra preparada')
    expect(app.store.userPoints).toBe(60)
    await clickButton(app.wrapper, data.quiz[0].answers.find(answer => answer.id === 'B').label)
    expect(app.wrapper.text()).toContain('Resposta correta!')
    expect(app.wrapper.text()).toContain(data.quiz[0].explanation)

    app.wrapper.unmount()
    app = await openApp('/quiz')
    expect(app.wrapper.text()).toContain('Pergunta 1 de 3')
    expect(app.wrapper.text()).toContain(data.quiz[0].explanation)
    await clickButton(app.wrapper, 'Continuar')
    for (const question of data.quiz.slice(1)) {
      const answer = question.answers.find(item => item.id === question.correctAnswer)
      await clickButton(app.wrapper, answer.label)
      expect(app.wrapper.text()).toContain(question.explanation)
      if (question.id === 'Q_03') {
        app.wrapper.unmount()
        app = await openApp('/quiz')
        expect(app.wrapper.text()).toContain('Pergunta 3 de 3')
        expect(app.wrapper.text()).toContain(question.explanation)
      }
      await clickButton(app.wrapper, 'Continuar')
    }

    expect(app.router.currentRoute.value.path).toBe('/results')
    expect(app.wrapper.text()).toContain('Serra preparada')
    expect(app.wrapper.text()).toContain('Pontos: 60/60')
    expect(app.wrapper.text()).toContain('Quiz: 3/3')

    await clickButton(app.wrapper, 'Consultar histórico')
    expect(app.wrapper.text()).toContain('Chegada da seca')
    expect(app.wrapper.text()).toContain('Efeito diferido do plano inicial')
    const select = app.wrapper.find('select')
    await select.setValue('NO_02')
    await clickButton(app.wrapper, 'Confirmar relação')
    expect(app.wrapper.text()).toContain('Esta decisão não determinou')
    await select.setValue('NO_01')
    await clickButton(app.wrapper, 'Confirmar relação')
    expect(app.wrapper.text()).toContain('Correto: o plano escolhido no NO_01')
    expect(app.store.causalLinks[0].isCorrect).toBe(true)
    expect(app.store.userPoints).toBe(60)

    await app.router.push('/game')
    await flushPromises()
    expect(app.router.currentRoute.value.path).toBe('/results')
    app.wrapper.unmount()
  })

  it('permite continuar uma partida guardada mesmo antes da primeira decisão', async () => {
    const app = await openApp('/')
    await clickButton(app.wrapper, 'Nova partida')
    await app.router.push('/')
    await flushPromises()
    expect(app.wrapper.text()).toContain('Continuar partida')
    await clickButton(app.wrapper, 'Continuar partida')
    expect(app.router.currentRoute.value.path).toBe('/game')
    expect(app.store.userPoints).toBe(0)
    app.wrapper.unmount()
  })

  it('permite pausar uma partida e retomá-la no menu', async () => {
    const app = await openApp('/')
    await clickButton(app.wrapper, 'Nova partida')
    await clickButton(app.wrapper, 'Parar partida')
    expect(app.router.currentRoute.value.path).toBe('/')
    expect(app.wrapper.text()).toContain('Partida pausada')
    expect(app.store.paused).toBe(true)

    await clickButton(app.wrapper, 'Continuar partida')
    expect(app.router.currentRoute.value.path).toBe('/game')
    expect(app.store.paused).toBe(false)
    app.wrapper.unmount()
  })

  it('redireciona quem tenta abrir o quiz ou os resultados antes de terminar', async () => {
    const app = await openApp('/results')
    expect(app.router.currentRoute.value.path).toBe('/game')
    await app.router.push('/quiz')
    await flushPromises()
    expect(app.router.currentRoute.value.path).toBe('/game')
    app.wrapper.unmount()
  })

  it('desativa opções sem orçamento e mantém a opção gratuita disponível', async () => {
    setActivePinia(createPinia())
    const store = useGameStore()
    store.nodes = structuredClone(data.nodes)
    for (const choice of 'BAAA') {
      const node = store.getCurrentNode
      expect(store.chooseOption(node.id, choice)).toBe(true)
      expect(store.goToNode(node.nextNode)).toBe(true)
    }
    expect(store.budget).toBe(5)
    const app = await openApp('/game')
    const buttons = app.wrapper.findAll('button')
    for (const choice of data.nodes[4].choices) {
      const button = buttons.find(item => item.attributes('aria-label') === `Escolher ${choice.label}`)
      expect(button.attributes('disabled') !== undefined).toBe(choice.cost > 5)
    }
    app.wrapper.unmount()
  })
})
