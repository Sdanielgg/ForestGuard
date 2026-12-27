<template>
  <section class="badges">
    <h2>Insígnias</h2>
    <ul>
      <li>
        Prevenir é Proteger —
        {{ gameStore.hasBadge('prevenir_e_proteger') ? 'conquistada' : 'por conquistar' }}
        (risco de incêndio igual ou inferior a 30)
      </li>
      <li>
        Voz da Comunidade —
        {{ gameStore.hasBadge('voz_da_comunidade') ? 'conquistada' : 'por conquistar' }}
        (confiança comunitária igual ou superior a 70)
      </li>
    </ul>
  </section>
</template>

<script>
import { useGameStore } from '../stores/gameStore'

export default {
  computed: {
    gameStore() {
      return useGameStore()
    }
  }
}
</script>
