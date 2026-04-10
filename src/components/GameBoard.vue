<script setup lang="ts">
import { useGameStore } from '@/stores/game'

const gameStore = useGameStore()
</script>

<template>
  <h1>Am I ...?</h1>
  <blockquote v-html="gameStore.response"></blockquote>
  <input type="text" v-model="gameStore.question" :disabled="gameStore.isBusy" />
  <button v-on:click="gameStore.askQuestion" :disabled="gameStore.isBusy">Ask</button>
</template>
