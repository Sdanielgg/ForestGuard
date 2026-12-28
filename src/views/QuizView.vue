<template>
  <main class="quiz-page">
    <section v-if="question" class="quiz-card">
      <p class="eyebrow">Quiz final</p>
      <h1>{{ question.question }}</h1>
      <p class="quiz-card__question-count">
        Pergunta {{ gameStore.quizIndex + 1 }} de {{ gameStore.quiz.length }}
      </p>

      <div class="quiz-card__answers">
        <button
          v-for="answer in question.answers"
          :key="answer.id"
          class="btn quiz-card__answer"
          :disabled="!!selectedAnswer"
          @click="selectAnswer(answer.id)"
        >
          {{ answer.label }}
        </button>
      </div>

      <div v-if="selectedAnswer" class="feedback">
        <p><strong>{{ selectedAnswer.isCorrect ? 'Resposta correta!' : 'Resposta incorreta!' }}</strong></p>
        <p>{{ question.explanation }}</p>
        <button class="btn" @click="nextQuestion">Continuar</button>
      </div>
    </section>
    <p v-else-if="error" class="status status--error">{{ error }}</p>
    <p v-else>A carregar...</p>
  </main>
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
