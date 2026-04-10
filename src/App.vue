<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useGameStore } from '@/stores/game'
import DebugPanel from '@/components/DebugPanel.vue'
import GameBoard from '@/components/GameBoard.vue'
import ModelLoader from '@/components/ModelLoader.vue'

const gameStore = useGameStore()
const showDebug = ref(false)

const TAP_THRESHOLD = 500
let tapCount = 0
let lastTapTime = 0

function onTitleTap() {
  const now = Date.now()
  if (now - lastTapTime > TAP_THRESHOLD) {
    tapCount = 0
  }
  tapCount++
  lastTapTime = now

  if (tapCount >= 3) {
    showDebug.value = !showDebug.value
    tapCount = 0
  }
}

onMounted(() => {
  gameStore.initModel()
})
</script>

<template>
  <div class="app">
    <DebugPanel v-if="showDebug" :secret-identity="gameStore.secretIdentity" />
    <GameBoard @title-tap="onTitleTap" />
    <ModelLoader
      v-if="gameStore.isModelLoading"
      :progress="gameStore.loadingProgress"
      :status="gameStore.loadingStatus"
    />
  </div>
</template>

<style>
html, body {
  margin: 0;
  padding: 0;
}

.app {
  max-width: 480px;
  margin: 0 auto;
  padding: 1rem;
  display: flex;
  flex-direction: column;
}
</style>
