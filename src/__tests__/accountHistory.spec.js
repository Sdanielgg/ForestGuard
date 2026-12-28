
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '../App.vue'
import HomeView from '../views/HomeView.vue'
import GameView from '../views/GameView.vue'
import QuizView from '../views/QuizView.vue'
import ResultsView from '../views/ResultsView.vue'
import LoginView from '../views/LoginView.vue'
import { useGameStore } from '../stores/gameStore'
import { useAuthStore } from '../stores/authStore'
import data from '../../db.json'

let history
let failPost
let loseResponse

function user(id) {
  return { id, name: 'Teste ' + id, email: id + '@example.invalid', badges: [] }
}

function response(value, status = 200) {
  return { ok: status < 400, status, json: async () => structuredClone(value) }
}

async function openApp(path, userId) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: HomeView },
      { path: '/game', component: GameView },
      { path: '/quiz', component: QuizView },
      { path: '/results', component: ResultsView },
      { path: '/login', component: LoginView }
    ]
  })
  const pinia = createPinia()
  const auth = useAuthStore(pinia)
  if (userId) auth.setUser(user(userId))
  await router.push(path)
  await router.isReady()
  const wrapper = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()
  return { wrapper, router, auth, store: useGameStore(pinia) }
}

function button(app, text) {
  const found = app.wrapper.findAll('button').find(item =>
    item.text() === text || item.attributes('aria-label') === text
  )
  expect(found, 'Botão não encontrado: ' + text).toBeTruthy()
  return found
}

async function click(app, text) {
  await button(app, text).trigger('click')
  await flushPromises()
}

async function choose(app, index, choiceId = 'C') {
  const choice = data.nodes[index].choices.find(item => item.id === choiceId)
  await click(app, 'Escolher ' + choice.label)
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  history = []
  failPost = false
  loseResponse = false
  vi.stubGlobal('fetch', vi.fn(async (url, options) => {
    const path = new URL(url)
    if (path.pathname === '/nodes') return response(data.nodes)
    if (path.pathname === '/quiz') return response(data.quiz)
    if (options?.method === 'PATCH' && path.pathname.startsWith('/users/')) {
      return response({ id: path.pathname.split('/').pop(), ...JSON.parse(options.body) })
    }
    if (options?.method === 'POST' && path.pathname === '/gameHistory') {
      if (failPost) return response(null, 503)
      const entry = JSON.parse(options.body)
      entry.id = 'server-' + (history.length + 1)
      history.push(entry)
      if (loseResponse) {
        loseResponse = false
        throw new Error('Ligação interrompida')
      }
      return response(entry, 201)
    }
    if (path.pathname === '/gameHistory') {
      if (path.searchParams.has('eventId')) {
        return response(history.filter(entry => entry.eventId === path.searchParams.get('eventId')))
      }
      return response(history.filter(entry => entry.userId === path.searchParams.get('userId')))
    }
    throw new Error('Pedido inesperado: ' + url)
  }))
})

afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

describe('sessão e histórico de partidas', () => {
  it('mantém os nós recolhidos até abrir o capítulo na modal', async () => {
    const savedEntry = {
      id: 'event-1',
      eventId: 'game-1_decision_NO_01',
      gameId: 'game-1',
      userId: 'a',
      entryType: 'decision',
      nodeId: 'NO_01',
      label: 'Escolher o plano inicial',
      cost: 25,
      points: 10,
      playerLevel: 'Vigilante',
      completed: false,
      createdAt: '2026-12-28T12:00:00.000Z',
      before: {
        budget: 100, fireRisk: 55, biodiversity: 60,
        communityTrust: 50, resilience: 40
      },
      after: {
        budget: 75, fireRisk: 35, biodiversity: 50,
        communityTrust: 55, resilience: 40
      }
    }
    const app = await openApp('/', 'a')
    app.wrapper.findComponent(HomeView).vm.userGameHistory = [savedEntry]
    await flushPromises()
    await click(app, 'Mais detalhes')

    expect(app.wrapper.text()).not.toContain('Escolher o plano inicial')
    const chapter = app.wrapper.find('details.game-modal__chapter')
    expect(chapter.attributes('open')).toBeUndefined()
    await chapter.find('summary').trigger('click')
    expect(chapter.attributes('open')).toBeDefined()
    expect(app.wrapper.text()).toContain('Escolher o plano inicial')
    app.wrapper.unmount()
  })

  it('bloqueia nova partida enquanto existe uma partida em curso', async () => {
    const app = await openApp('/', 'a')
    await click(app, 'Nova partida')
    await app.router.push('/')
    await flushPromises()

    const novaPartida = button(app, 'Nova partida')
    expect(novaPartida.attributes('disabled')).toBeDefined()
    expect(app.wrapper.text()).toContain('Continuar partida')

    await novaPartida.trigger('click')
    await flushPromises()
    expect(app.store.currentGameId).not.toBeNull()
    app.wrapper.unmount()
  })

  it('persiste insígnias desbloqueadas na conta pela API', async () => {
    const app = await openApp('/', 'a')
    app.store.fireRisk = 30
    app.store.communityTrust = 70
    app.store.evaluateBadges()
    await flushPromises()

    expect(app.auth.user.badges).toEqual([
      'prevenir_e_proteger',
      'voz_da_comunidade'
    ])
    expect(vi.mocked(fetch)).toHaveBeenCalledWith(
      expect.stringMatching(/\/users\/a$/),
      expect.objectContaining({
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' }
      })
    )
    app.wrapper.unmount()
  })

  it('mantém a sessão após atualizar a página, sem guardar a palavra-passe', async () => {
    let app = await openApp('/', 'a')
    app.auth.setUser({ ...user('a'), passwordHash: 'não guardar' })
    expect(sessionStorage.getItem('forestguard_session')).not.toContain('passwordHash')
    app.wrapper.unmount()

    app = await openApp('/')
    expect(app.auth.user.id).toBe('a')
    expect(app.wrapper.text()).toContain('Sessão iniciada como Teste a')
    await click(app, 'Terminar sessão')
    expect(sessionStorage.getItem('forestguard_session')).toBeNull()
    app.wrapper.unmount()
  })

  it('cada conta retoma apenas a própria partida', async () => {
    let app = await openApp('/', 'a')
    await click(app, 'Nova partida')
    await choose(app, 0)
    await click(app, 'Parar partida')
    await click(app, 'Terminar sessão')
    expect(app.store.currentGameId).toBeNull()
    app.wrapper.unmount()

    app = await openApp('/', 'b')
    expect(app.wrapper.text()).not.toContain('Continuar partida')
    await click(app, 'Nova partida')
    await choose(app, 0, 'B')
    expect(app.store.currentGameUserId).toBe('b')
    expect(app.store.budget).toBe(65)
    app.wrapper.unmount()

    app = await openApp('/', 'a')
    await click(app, 'Continuar partida')
    expect(app.store.currentGameUserId).toBe('a')
    expect(app.store.budget).toBe(100)
    expect(app.store.userPoints).toBe(10)
    app.wrapper.unmount()
  })

  it('migra uma gravação antiga para a conta correta', async () => {
    localStorage.setItem('forestguard_save_v1', JSON.stringify({
      currentGameId: 'old-game', currentGameUserId: 'a', currentNode: 'NO_01',
      userPoints: 10, decisionHistory: []
    }))
    let app = await openApp('/', 'b')
    expect(app.wrapper.text()).not.toContain('Continuar partida')
    expect(localStorage.getItem('forestguard_save_v1:a')).not.toBeNull()
    app.wrapper.unmount()

    app = await openApp('/', 'a')
    expect(app.store.currentGameId).toBe('old-game')
    expect(app.store.userPoints).toBe(10)
    app.wrapper.unmount()
  })

  it('guarda decisões pendentes e reenvia após recarregar a página', async () => {
    let app = await openApp('/', 'a')
    await click(app, 'Nova partida')
    failPost = true
    await choose(app, 0)
    expect(app.wrapper.text()).toContain('Tentar guardar novamente')
    expect(button(app, 'Continuar').attributes('disabled')).toBeDefined()
    expect(app.store.pendingHistory).toHaveLength(1)
    expect(history).toHaveLength(0)
    app.wrapper.unmount()

    failPost = false
    app = await openApp('/game')
    expect(history.map(entry => entry.nodeId)).toEqual(['NO_01'])
    expect(app.store.pendingHistory).toHaveLength(0)
    expect(app.store.userPoints).toBe(10)
    await click(app, 'Continuar')
    await choose(app, 1)
    expect(history.map(entry => entry.nodeId)).toEqual(['NO_01', 'NO_02'])
    app.wrapper.unmount()
  })

  it('não duplica a decisão quando o servidor guarda mas a resposta se perde', async () => {
    let app = await openApp('/', 'a')
    await click(app, 'Nova partida')
    loseResponse = true
    await choose(app, 0)
    expect(history).toHaveLength(1)
    expect(app.store.pendingHistory).toHaveLength(1)
    app.wrapper.unmount()

    app = await openApp('/game')
    expect(history).toHaveLength(1)
    expect(app.store.pendingHistory).toHaveLength(0)
    await click(app, 'Continuar')
    expect(app.store.currentNode).toBe('NO_02')
    app.wrapper.unmount()
  })

  it('conserva o último feedback até continuar e guarda os oito eventos', async () => {
    let app = await openApp('/', 'a')
    await click(app, 'Nova partida')
    for (let index = 0; index < 6; index++) {
      await choose(app, index)
      if (index < 5) await click(app, 'Continuar')
    }
    expect(history.map(entry => entry.entryType)).toEqual([
      'decision', 'decision', 'decision', 'decision',
      'drought', 'delayed_effect', 'decision', 'decision'
    ])
    expect(history.at(-1)).toMatchObject({
      userId: 'a', points: 60, completed: true, ending: 'Serra em risco'
    })
    expect(app.store.completed).toBe(false)
    app.wrapper.unmount()

    app = await openApp('/game')
    expect(app.router.currentRoute.value.path).toBe('/game')
    expect(app.wrapper.text()).toContain('Resultado da decisão')
    expect(app.wrapper.text()).toContain('Desfecho: Serra em risco')
    await click(app, 'Continuar')
    expect(app.router.currentRoute.value.path).toBe('/quiz')
    expect(app.store.completed).toBe(true)
    expect(history).toHaveLength(8)
    app.wrapper.unmount()
  })
})
