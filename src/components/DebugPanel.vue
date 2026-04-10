<script setup lang="ts">
defineProps<{
  secretIdentity: string
}>()
</script>

<template>
  <div>
    <h2>Debug</h2>
    <p>Your secret identity is {{ secretIdentity }}</p>
  </div>
</template>
