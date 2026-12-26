<template>
  <main>
    <h1>Resultados da partida</h1>
    <h2>{{ gameStore.ending }}</h2>
    <p>Nível: {{ gameStore.levelLabel }}</p>
    <p>Pontos: {{ gameStore.userPoints }}/60</p>
    <p>Quiz: {{ gameStore.quizScore }}/3</p>

    <h2>Estado final da serra</h2>
    <p>Orçamento: {{ gameStore.budget }} créditos</p>
    <p>Risco de incêndio: {{ gameStore.fireRisk }}%</p>
    <p>Biodiversidade: {{ gameStore.biodiversity }}%</p>
    <p>Confiança: {{ gameStore.communityTrust }}%</p>
    <p>Resiliência: {{ gameStore.resilience }}%</p>

    <Badges />
    <History />
    <button @click="newGame">Jogar novamente</button>
    <RouterLink to="/">Voltar ao menu</RouterLink>
  </main>
</template>

<script>
import Badges from '../components/Badges.vue'
import History from '../components/History.vue'
import { useGameStore } from '../stores/gameStore'

export default {
  components: { Badges, History },
  computed: {
    gameStore() {
      return useGameStore()
    }
  },
  created() {
    this.gameStore.loadGame()
    if (!this.gameStore.completed) this.$router.replace('/game')
    else if (!this.gameStore.quizFinished) this.$router.replace('/quiz')
  },
  methods: {
    newGame() {
      this.gameStore.resetGame()
      this.gameStore.saveGame()
      this.$router.push('/game')
    }
  }
}
</script>
