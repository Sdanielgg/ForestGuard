<template>
  <main class="home">
    <h1>ForestGuard</h1>

    <p>Protege a Serra de Valverde através das tuas decisões.</p>

    <p v-if="authStore.isAuthenticated">
      Sessão iniciada como {{ authStore.user.name }}.
    </p>
    <RouterLink v-else to="/login">Iniciar sessão</RouterLink>
    <button v-if="authStore.isAuthenticated" @click="authStore.logout">
      Terminar sessão
    </button>

    <button @click="newGame">Nova partida</button>

    <button v-if="hasSavedGame" @click="continueGame">
      Continuar partida
    </button>
  </main>
</template>

<script>
import { useAuthStore } from '../stores/authStore'
import { useGameStore } from '../stores/gameStore'

export default {
  data() {
    return { hasSavedGame: false }
  },

  computed: {
    authStore() {
      return useAuthStore()
    },

    gameStore() {
      return useGameStore()
    }
  },

  created() {
    this.hasSavedGame = this.gameStore.loadGame()
  },

  methods: {
    newGame() {
      this.gameStore.resetGame()
      this.gameStore.saveGame()
      this.$router.push('/game')
    },

    continueGame() {
      if (this.gameStore.completed) {
        if (this.gameStore.quizFinished) {
          this.$router.push('/results')
        } else {
          this.$router.push('/quiz')
        }
      } else {
        this.$router.push('/game')
      }
    }
  }
}
</script>
