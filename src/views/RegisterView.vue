<template>
  <main class="auth-page">
    <section class="auth-card">
      <p class="eyebrow">ForestGuard</p>
      <h1>Criar conta</h1>
      <p class="auth-card__subtitle">Cria uma conta para guardar o teu progresso.</p>

      <form @submit.prevent="submitRegistration">
        <div>
          <label for="register-name">Nome</label>
          <input
            id="register-name"
            v-model.trim="name"
            type="text"
            name="name"
            autocomplete="name"
            required
          >
        </div>

        <div>
          <label for="register-email">Email</label>
          <input
            id="register-email"
            v-model.trim="email"
            type="email"
            name="email"
            autocomplete="email"
            required
          >
        </div>

        <div>
          <label for="register-password">Palavra-passe</label>
          <input
            id="register-password"
            v-model="password"
            type="password"
            name="password"
            autocomplete="new-password"
            minlength="8"
            required
          >
        </div>

        <div>
          <label for="register-password-confirmation">Confirmar palavra-passe</label>
          <input
            id="register-password-confirmation"
            v-model="passwordConfirmation"
            type="password"
            name="passwordConfirmation"
            autocomplete="new-password"
            minlength="8"
            required
          >
        </div>

        <button class="btn" type="submit" :disabled="isSubmitting">
          {{ isSubmitting ? 'A criar conta...' : 'Criar conta' }}
        </button>
      </form>

      <p v-if="message" class="status" role="status">{{ message }}</p>
      <p class="auth-card__links">Já tens conta? <RouterLink to="/login">Iniciar sessão</RouterLink></p>
      <RouterLink to="/">Voltar ao início</RouterLink>
    </section>
  </main>
</template>

<script>
import { createUser } from '../api/api'
import { useAuthStore } from '../stores/authStore'

const API_BASE_URL = 'http://localhost:3000'

export default {
  data() {
    return {
      name: '',
      email: '',
      password: '',
      passwordConfirmation: '',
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
    async submitRegistration() {
      if (this.password !== this.passwordConfirmation) {
        this.message = 'As palavras-passe não coincidem.'
        return
      }

      this.isSubmitting = true
      this.message = ''

      try {
        const user = await createUser(API_BASE_URL, {
          name: this.name,
          email: this.email,
          password: this.password
        })
        this.authStore.setUser(user)
        this.password = ''
        this.passwordConfirmation = ''
        await this.$router.push('/')
      } catch (error) {
        this.message = error instanceof Error
          ? error.message
          : 'Não foi possível criar a conta.'
      } finally {
        this.isSubmitting = false
      }
    }
  }
}
</script>
