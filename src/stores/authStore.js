import { defineStore } from 'pinia'
import { updateUserBadges } from '../api/api'

const SESSION_KEY = 'forestguard_session'
const API_BASE_URL = 'http://localhost:3000'

function validUser(user) {
  return user && typeof user.id === 'string' &&
    typeof user.name === 'string' && typeof user.email === 'string' &&
    Array.isArray(user.badges)
}

function sessionUser() {
  try {
    const user = JSON.parse(sessionStorage.getItem(SESSION_KEY))
    return validUser(user) ? user : null
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: sessionUser()
  }),

  getters: {
    isAuthenticated: (state) => state.user !== null
  },

  actions: {
    setUser(user) {
      if (!validUser(user)) {
        throw new Error('Dados de utilizador inválidos.')
      }

      this.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        badges: [...user.badges]
      }
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(this.user))
    },

    logout() {
      this.user = null
      sessionStorage.removeItem(SESSION_KEY)
    },

    async addBadge(badgeId) {
      if (!this.user || this.user.badges.includes(badgeId)) return

      const badges = [...this.user.badges, badgeId]
      this.user = { ...this.user, badges }
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(this.user))

      try {
        await updateUserBadges(API_BASE_URL, this.user.id, badges)
      } catch (error) {
        console.error('Erro ao guardar a insígnia no servidor:', error)
      }
    }
  }
})
