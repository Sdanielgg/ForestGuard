<template>
  <main v-if="node">
    <h2>{{ gameStore.currentChapter.title }}</h2>

    <p>Orçamento: {{ gameStore.budget }} créditos</p>
    <p>Risco de incêndio: {{ gameStore.fireRisk }}%</p>
    <p>Biodiversidade: {{ gameStore.biodiversity }}%</p>
    <p>Confiança: {{ gameStore.communityTrust }}%</p>
    <p>Resiliência: {{ gameStore.resilience }}%</p>
    <p>Pontos: {{ gameStore.userPoints }}</p>

    <h2>{{ node.title }}</h2>
    <p>{{ node.text }}</p>

    <div v-for="choice in node.choices" :key="choice.id">
      <button
        @click="selectChoice(choice)"
        :disabled="!gameStore.canAffordChoice(choice.cost)"
      >
        {{ choice.label }} — {{ choice.cost }} créditos
      </button>
    </div>
  </main>

  <p v-else>A carregar...</p>
</template>

<script>
import { useGameStore } from '../stores/gameStore'

export default {
  computed: {
    gameStore() {
      return useGameStore()
    },

    node() {
      return this.gameStore.getCurrentNode
    }
  },

  async created() {
    this.gameStore.loadGame()
    await this.gameStore.fetchNodes()
  },

  methods: {
    selectChoice(choice) {
      if (this.gameStore.chooseOption(this.node.id, choice)) {
        if (this.node.nextNode) {
          this.gameStore.goToNode(this.node.nextNode)
        } else {
          this.gameStore.finishGame()
          this.$router.push('/quiz')
        }
      }
    }
  }
}
</script>