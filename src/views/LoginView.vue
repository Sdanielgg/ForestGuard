<template>
  <main class="auth-page">
    <section class="auth-card">
      <p class="eyebrow">ForestGuard</p>
      <h1>Iniciar sessão</h1>
      <p class="auth-card__subtitle">Entra na tua conta e continua a proteger a serra.</p>

      <form @submit.prevent="submitLogin">
        <div>
          <label for="login-email">Email</label>
          <input
            id="login-email"
            v-model.trim="email"
            type="email"
            name="email"
            autocomplete="username"
            required
          >
        </div>

        <div>
          <label for="login-password">Palavra-passe</label>
          <input
            id="login-password"
            v-model="password"
            type="password"
            name="password"
            autocomplete="current-password"
            required
          >
        </div>

        <button class="btn" type="submit" :disabled="isSubmitting">
          {{ isSubmitting ? 'A entrar...' : 'Entrar' }}
        </button>
      </form>

      <p v-if="message" class="status" role="status">{{ message }}</p>
      <p class="auth-card__links">Ainda não tens conta? <RouterLink to="/register">Criar conta</RouterLink></p>
      <RouterLink to="/">Voltar ao início</RouterLink>
    </section>
  </main>
</template>

<script>
import { loginUser } from '../api/api'
import { useAuthStore } from '../stores/authStore'

const API_BASE_URL = 'http://localhost:3000'

export default {
  data() {
    return {
      email: '',
      password: '',
      message: '',
      isSubmitting: false
    }
  },

  computed: {
    authStore() {
      return useAuthStore()
    }
  },

  methods: {
    async submitLogin() {
      this.message = ''
      this.isSubmitting = true

      try {
        const user = await loginUser(API_BASE_URL, {
          email: this.email,
          password: this.password
        })
        this.authStore.setUser(user)
        this.password = ''
        await this.$router.push('/')
      } catch (error) {
        this.message = error instanceof Error
          ? error.message
          : 'Não foi possível iniciar sessão.'
      } finally {
        this.isSubmitting = false
      }
    }
  }
}
</script>
