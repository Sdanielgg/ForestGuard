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

    <h2>Insígnias conquistadas</h2>

    <p v-if="gameStore.hasBadge('prevenir_e_proteger')">
      Prevenir é Proteger
    </p>

    <p v-if="gameStore.hasBadge('voz_da_comunidade')">
      Voz da Comunidade
    </p>

    <p v-if="gameStore.unlockedBadges.length === 0">
      Nenhuma insígnia conquistada.
    </p>

    <h2>Histórico de decisões</h2>

    <ul>
      <li v-for="decision in decisions" :key="decision.nodeId">
        {{ decision.label }} — {{ decision.cost }} créditos
      </li>
    </ul>

    <button @click="newGame">Jogar novamente</button>
    <RouterLink to="/">Voltar ao menu</RouterLink>
  </main>
</template>

<script>
import { useGameStore } from '../stores/gameStore'

export default {
  computed: {
    gameStore() {
      return useGameStore()
    },

    decisions() {
      return this.gameStore.decisionHistory.filter(
        entry => entry.type === 'decision'
      )
    }
  },

  created() {
    this.gameStore.loadGame()

    if (!this.gameStore.completed) {
      this.$router.push('/game')
    } else if (this.gameStore.quizAnswers.length < 3) {
      this.$router.push('/quiz')
    }
  },

  methods: {
    newGame() {
      this.gameStore.resetGame()
      this.$router.push('/game')
    }
  }
}
</script>