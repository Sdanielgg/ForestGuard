import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import GameView from '../views/GameView.vue'
import QuizView from '../views/QuizView.vue'
import ResultsView from '../views/ResultsView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import { useAuthStore } from '../stores/authStore'
import { useGameStore } from '../stores/gameStore'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: HomeView },
    { path: '/login', component: LoginView },
    { path: '/register', component: RegisterView },
    { path: '/game', component: GameView, meta: { requiresAuth: true, requiresGame: true } },
    { path: '/quiz', component: QuizView, meta: { requiresAuth: true, requiresCompletedGame: true } },
    { path: '/results', component: ResultsView, meta: { requiresAuth: true, requiresFinishedQuiz: true } }
  ]
})

router.beforeEach((to) => {
  const authStore = useAuthStore()
  const gameStore = useGameStore()

  if ((to.path === '/login' || to.path === '/register') && authStore.isAuthenticated) {
    return '/'
  }

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return '/login'
  }

  if (to.meta.requiresGame) {
    gameStore.loadGame()
    if (!gameStore.currentGameId) return '/'
  }

  if (to.meta.requiresCompletedGame) {
    gameStore.loadGame()
    if (!gameStore.completed) return '/game'
  }

  if (to.meta.requiresFinishedQuiz) {
    gameStore.loadGame()
    if (!gameStore.completed) return '/game'
    if (!gameStore.quizFinished) return '/quiz'
  }

  return true
})

export default router