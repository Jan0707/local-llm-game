<script setup lang="ts">
import { onMounted } from 'vue'
import { useGameStore } from '@/stores/game'
import DebugPanel from '@/components/DebugPanel.vue'
import GameBoard from '@/components/GameBoard.vue'
import ModelLoader from '@/components/ModelLoader.vue'

const gameStore = useGameStore()

onMounted(() => {
  gameStore.initModel()
})
</script>

<template>
  <DebugPanel :secret-identity="gameStore.secretIdentity" />
  <GameBoard />
  <ModelLoader
    v-if="gameStore.isModelLoading"
    :progress="gameStore.loadingProgress"
    :status="gameStore.loadingStatus"
  />
</template>
