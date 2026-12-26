<template>
  <main class="home">
    <h1>ForestGuard</h1>

    <p>Protege a Serra de Valverde através das tuas decisões.</p>

    <button @click="newGame">Nova partida</button>

    <button v-if="hasSavedGame" @click="continueGame">
      Continuar partida
    </button>
  </main>
</template>

<script>
import { useGameStore } from '../stores/gameStore'

export default {
  data() {
    return { hasSavedGame: false }
  },

  computed: {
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
