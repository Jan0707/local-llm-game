<script setup lang="ts">
import { useGameStore } from '@/stores/game'
import { useDictationStore } from '@/stores/dictation'

const gameStore = useGameStore()
const dictationStore = useDictationStore()

defineEmits<{
  titleTap: []
}>()
</script>

<template>
  <div class="game-board">
    <h1 class="title" @click="$emit('titleTap')">Am I ...?</h1>
    <blockquote class="response" v-html="gameStore.response"></blockquote>
    <div class="input-row">
      <input
        type="text"
        v-model="gameStore.question"
        :disabled="gameStore.isBusy"
        placeholder="Ask a yes/no question..."
        @keydown.enter="gameStore.askQuestion"
      />
      <button
        v-on:click="gameStore.askQuestion"
        :disabled="gameStore.isBusy || dictationStore.status !== 'idle'"
      >
        Ask
      </button>
    </div>
    <button
      v-if="dictationStore.isAvailable"
      class="dictate-btn"
      :class="{ recording: dictationStore.status === 'recording' }"
      :disabled="gameStore.isBusy || dictationStore.status === 'transcribing'"
      @click="dictationStore.toggleRecording()"
    >
      {{ dictationStore.buttonLabel }}
      <span v-if="dictationStore.status === 'loading'">
        ({{ dictationStore.loadingProgress }}%)
      </span>
    </button>
    <p v-if="dictationStore.error" class="dictation-error">
      {{ dictationStore.error }}
    </p>
  </div>
</template>

<style scoped>
.game-board {
  flex: 0;
  display: flex;
  flex-direction: column;
}

.title {
  text-align: center;
  font-size: 1.75rem;
  margin: 0.5rem 0;
  user-select: none;
  -webkit-user-select: none;
}

.response {
  flex: 0;
  margin: 1rem 0;
  padding: 1rem;
  border-left: 4px solid #ccc;
  font-size: 1.125rem;
  word-break: break-word;
}

.input-row {
  display: flex;
  gap: 0.5rem;
}

.input-row input {
  flex: 1;
  padding: 0.75rem;
  font-size: 1rem;
  border: 1px solid #ccc;
  border-radius: 8px;
  min-width: 0;
}

.input-row button {
  padding: 0.75rem 1.25rem;
  font-size: 1rem;
  border: none;
  border-radius: 8px;
  background: #4caf50;
  color: white;
  cursor: pointer;
  white-space: nowrap;
}

.input-row button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.dictate-btn {
  width: 100%;
  margin-top: 0.5rem;
  padding: 0.75rem;
  font-size: 1rem;
  border: 2px solid #4caf50;
  border-radius: 8px;
  background: white;
  color: #4caf50;
  cursor: pointer;
}

.dictate-btn.recording {
  background: #f44336;
  border-color: #f44336;
  color: white;
  animation: pulse 1.5s infinite;
}

.dictate-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}

.dictation-error {
  color: #f44336;
  font-size: 0.875rem;
  margin: 0.25rem 0 0;
}
</style>
