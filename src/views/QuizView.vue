<template>
  <main v-if="question">
    <h1>Quiz final</h1>
    <p>Pergunta {{ gameStore.quizIndex + 1 }} de {{ gameStore.quiz.length }}</p>
    <h2>{{ question.question }}</h2>

    <div v-for="answer in question.answers" :key="answer.id">
      <button :disabled="!!selectedAnswer" @click="selectAnswer(answer.id)">
        {{ answer.label }}
      </button>
    </div>

    <div v-if="selectedAnswer">
      <p>{{ selectedAnswer.isCorrect ? 'Resposta correta!' : 'Resposta incorreta!' }}</p>
      <p>{{ question.explanation }}</p>
      <button @click="nextQuestion">Continuar</button>
    </div>
  </main>
  <p v-else-if="error">{{ error }}</p>
  <p v-else>A carregar...</p>
</template>

<script>
import { useGameStore } from '../stores/gameStore'

export default {
  data() {
    return { error: '' }
  },
  computed: {
    gameStore() {
      return useGameStore()
    },
    question() {
      return this.gameStore.quiz[this.gameStore.quizIndex]
    },
    selectedAnswer() {
      if (!this.question) return null
      return this.gameStore.quizAnswers.find(answer => answer.questionId === this.question.id)
    }
  },
  async created() {
    this.gameStore.loadGame()
    if (!this.gameStore.completed) {
      this.$router.replace('/game')
      return
    }
    if (this.gameStore.quizFinished) {
      this.$router.replace('/results')
      return
    }

    try {
      await this.gameStore.fetchQuiz()
    } catch (error) {
      this.error = 'Não foi possível carregar o quiz. Verifica se o json-server está a funcionar.'
    }
  },
  methods: {
    selectAnswer(answerId) {
      this.gameStore.answerQuestion(this.question.id, answerId)
    },
    nextQuestion() {
      if (this.gameStore.advanceQuiz() && this.gameStore.quizFinished) {
        this.$router.push('/results')
      }
    }
  }
}
</script>
