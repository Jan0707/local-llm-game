<script setup lang="ts">
import { pipeline } from '@huggingface/transformers'

const secretIdentity = 'Albert Einstein'
let response = '...'
let question = ''
// Create a text-generation pipeline with WebGPU acceleration
//const generator = await pipeline('text-generation', 'google/gemma-4-E2B-it', {
//  device: 'webgpu',
//  dtype: 'q4', // 4-bit quantization to save VRAM
//})

//const output = await generator('How do I build a web agent?', { max_new_tokens: 128 })
//console.log(output[0].generated_text)

const handleQuestion = function () {
  console.log('Question: ', question);
}
</script>

<template>
  <div>
    <h2>Debug</h2>
    <p>Your secret identity is {{ secretIdentity }}</p>
  </div>

  <h1>Am I ...?</h1>
  <blockquote v-html="response"></blockquote>
  <input type="text" v-model="question" /><button v-on:click="handleQuestion">Ask</button>
</template>

<style scoped></style>
