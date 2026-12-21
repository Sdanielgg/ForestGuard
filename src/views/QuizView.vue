<template>
  <main v-if="question">
    <h1>Quiz final</h1>

    <p>Pergunta {{ index + 1 }} de {{ gameStore.quiz.length }}</p>

    <h2>{{ question.question }}</h2>

    <div v-for="answer in question.answers" :key="answer.id">
      <button
        @click="selectAnswer(answer)"
        :disabled="selectedAnswer !== null"
      >
        {{ answer.label }}
      </button>
    </div>

    <div v-if="selectedAnswer !== null">
      <p v-if="selectedAnswer === question.correctAnswer">
        Resposta correta!
      </p>

      <p v-else>Resposta incorreta!</p>

      <p>{{ question.explanation }}</p>

      <button @click="nextQuestion">Continuar</button>
    </div>
  </main>

  <p v-else>A carregar...</p>
</template>

<script>
import { useGameStore } from '../stores/gameStore'

export default {
  data() {
    return {
      index: 0,
      selectedAnswer: null
    }
  },

  computed: {
    gameStore() {
      return useGameStore()
    },

    question() {
      return this.gameStore.quiz[this.index]
    }
  },

  async created() {
    this.gameStore.loadGame()

    if (!this.gameStore.completed) {
      this.$router.push('/game')
      return
    }

    await this.gameStore.fetchQuiz()
    this.index = this.gameStore.quizAnswers.length

    if (this.index === this.gameStore.quiz.length) {
      this.$router.push('/results')
    }
  },

  methods: {
    selectAnswer(answer) {
      this.selectedAnswer = answer.id

      this.gameStore.answerQuestion(
        this.question.id,
        answer.id,
        answer.id === this.question.correctAnswer
      )
    },

    nextQuestion() {
      this.index++
      this.selectedAnswer = null

      if (this.index === this.gameStore.quiz.length) {
        this.$router.push('/results')
      }
    }
  }
}
</script>