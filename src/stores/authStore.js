import { defineStore } from 'pinia'

const SESSION_KEY = 'forestguard_session'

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
    }
  }
})
