<script setup lang="ts">
defineProps<{
  progress: number
  status: string
}>()
</script>

<template>
  <div class="loading">
    <p>{{ status }}</p>
    <div class="progress-bar">
      <div class="progress-fill" :style="{ width: progress + '%' }"></div>
    </div>
  </div>
</template>

<style scoped>
.loading {
  margin-top: 1rem;
  text-align: center;
}

.loading p {
  font-size: 0.875rem;
  color: #666;
  margin-bottom: 0.5rem;
}

.progress-bar {
  width: 100%;
  height: 8px;
  background: #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #4caf50;
  border-radius: 4px;
  transition: width 0.2s ease;
}
</style>
