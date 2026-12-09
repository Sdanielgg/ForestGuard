import { defineStore } from "pinia";

export const useGameStore = defineStore("game", {
  state: () => ({
    userPoints: 0,
    budget: 100,
    fireRisk: 55,
    biodiversity: 60,
    communityTrust: 50,
    resilience: 40,
    currentNode: "NO_01",
    currentLevel: 1,
    preventionPlan: null,
    delayedEffectApplied: false,
    unlockedBadges: [],
    visitedNodes: ["NO_01"],
    decisionHistory: [],
    dashboardViews: 0,
    historyViews: 0,
    quizAnswers: [],
    completed: false,
    ending: null,
  }),
  getters: {
currentLevelName(state) {
      const levelNames = {
        1: "Iniciante",
        2: "Intermediário",
        3: "Avançado",
      };
      return levelNames[state.currentLevel] || "Desconhecido";
    },
    currentChapter(state) {
      const chapterNames = {
        1: "Capítulo 1: Introdução",
        2: "Capítulo 2: Desafios",
        3: "Capítulo 3: Conclusão",
      };
      return chapterNames[state.currentLevel] || "Desconhecido";
    }
  },
  actions: {
    async carregarItens() {
      try {
        const response = await fetch("http://localhost:3000/itens");
        const data = await response.json();
        this.itens = data;
      } catch (err) {
        console.error("Erro ao carregar os dados", err);
      }
    },
    async criarItem(novoItem) {
      try {
        const response = await fetch("http://localhost:3000/itens", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(novoItem),
        });
        const data = await response.json();
        this.itens.push(data);
      } catch (err) {
        console.error("Erro ao criar o item", err);
      }
    },
    async atualizarItem(id, dadosAtualizados) {
      try {
        const response = await fetch(`http://localhost:3000/itens/id`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dadosAtualizados),
        });
        const data = await response.json();
        const idx = this.itens.findIndex(
          (item) => String(item.id) === String(id),
        );
        if (idx !== -1) {
          this.itens[idx] = data;
        }
      } catch (err) {
        console.error("Erro ao atualizar o item", err);
      }
    },
    async removerItem(id) {
      try {
        await fetch(`http://localhost:3000/itens/id`, {
          method: "DELETE",
        });
        this.itens = this.itens.filter(
          (item) => String(item.id) !== String(id),
        );
      } catch (err) {
        console.error("Erro ao remover o item", err);
      }
    },
  },
});
