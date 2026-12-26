import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null
  }),

  getters: {
    isAuthenticated: (state) => state.user !== null
  },

  actions: {
    setUser(user) {
      if (
        !user ||
        typeof user.id !== 'string' ||
        typeof user.name !== 'string' ||
        typeof user.email !== 'string' ||
        !Array.isArray(user.badges)
      ) {
        throw new Error('Dados de utilizador inválidos.')
      }

      this.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        badges: [...user.badges]
      }
    },

    logout() {
      this.user = null
    }
  }
})
