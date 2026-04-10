<script setup lang="ts">
defineProps<{
  secretIdentity: string
}>()
</script>

<template>
  <div class="debug-panel">
    <p><strong>Debug:</strong> {{ secretIdentity }}</p>
  </div>
</template>

<style scoped>
.debug-panel {
  padding: 0.5rem 0.75rem;
  background: #fff3cd;
  border: 1px solid #ffc107;
  border-radius: 8px;
  font-size: 0.875rem;
  margin-bottom: 0.5rem;
}

.debug-panel p {
  margin: 0;
}
</style>
