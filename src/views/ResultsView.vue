<template>
  <main class="results-page">
    <section class="results-card">
      <p class="eyebrow">Resultados da partida</p>
      <h1>{{ gameStore.ending }}</h1>
      <p class="results-card__subtitle">Nível: {{ gameStore.levelLabel }}</p>

      <div class="results-card__score">
        <p><strong>Pontos:</strong> {{ gameStore.userPoints }}/60</p>
        <p><strong>Quiz:</strong> {{ gameStore.quizScore }}/3</p>
      </div>

      <h2>Estado final da serra</h2>
      <ul>
        <li>Orçamento: {{ gameStore.budget }} créditos</li>
        <li>Risco de incêndio: {{ gameStore.fireRisk }}%</li>
        <li>Biodiversidade: {{ gameStore.biodiversity }}%</li>
        <li>Confiança: {{ gameStore.communityTrust }}%</li>
        <li>Resiliência: {{ gameStore.resilience }}%</li>
      </ul>

      <Badges />
      <History />

      <div class="results-card__actions">
        <button class="btn" type="button" @click="newGame">Jogar novamente</button>
        <RouterLink class="btn btn--secondary" to="/">Voltar ao menu</RouterLink>
      </div>
    </section>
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
