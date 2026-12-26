<template>
  <div>
    <label for="decision-progress">Progresso: {{ value }}/{{ max }} decisões</label>
    <progress id="decision-progress" :value="value" :max="max">
      {{ value }}/{{ max }}
    </progress>
  </div>
</template>

<script>
export default {
  props: {
    value: { type: Number, required: true },
    max: { type: Number, default: 6 }
  }
}
</script>
