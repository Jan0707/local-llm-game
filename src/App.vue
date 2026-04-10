<script setup lang="ts">
import { AutoProcessor, Gemma4ForConditionalGeneration } from '@huggingface/transformers'
import { ref, onMounted } from 'vue'

const MODEL_ID = 'onnx-community/gemma-4-E2B-it-ONNX'

const secretIdentity = 'Albert Einstein'
const response = ref('...')
const question = ref('')
const isLoading = ref(true)
const loadingProgress = ref(0)
const loadingStatus = ref('Initializing...')

const getPrompt = function (secretIdentity: string, question: string) {
  return `
    You are playing a game of "Who am I?" in which you are the answer-giver to the player.
    The player's secret identity is "${secretIdentity}".

    The player's current question is:
    > ${question}

    The rules are
    * You may only reveal the secret identity if the player guessed it correctly. In that case immediately say "That is correct.".
    * The only valid questions to you are those that could be answered by "Yes" or "No".
    * If the question is invalid, do immediately answer with "That is not a valid question!".
    * If the question is valid, but you don't confidently know the answer, say "I cannot answer that."
    * If you can answer the question with either "Yes" or "No" then only respond with "Yes" or "No".

    Now, answer the player's question, but keep it mind that you can only answer with:
    * "Yes"
    * "No"
    * "That is correct."
    * "I cannot answer that."
    * "That is not a valid question!"
  `
}

let processor: Awaited<ReturnType<typeof AutoProcessor.from_pretrained>> | null = null
let model: InstanceType<typeof Gemma4ForConditionalGeneration> | null = null

const onProgress = (info: Record<string, unknown>) => {
  if (info.status === 'progress_total') {
    loadingProgress.value = Math.round(info.progress as number)
    loadingStatus.value = `Downloading model... ${loadingProgress.value}%`
  } else if (info.status === 'initiate') {
    loadingStatus.value = `Loading ${info.file as string}...`
  }
}

onMounted(async () => {
  ;[processor, model] = await Promise.all([
    AutoProcessor.from_pretrained(MODEL_ID, { progress_callback: onProgress }),
    Gemma4ForConditionalGeneration.from_pretrained(MODEL_ID, {
      dtype: 'q4f16',
      device: 'webgpu',
      progress_callback: onProgress,
    }) as Promise<InstanceType<typeof Gemma4ForConditionalGeneration>>,
  ])
  isLoading.value = false
  response.value = 'Ask me a yes/no question!'
})

const handleQuestion = async function () {
  if (!processor || !model || isLoading.value || !question.value.trim()) return

  isLoading.value = true
  response.value = 'Thinking...'

  const messages = [
    {
      role: 'user',
      content: [{ type: 'text', text: getPrompt(secretIdentity, question.value) }],
    },
  ]

  const prompt = (processor as any).apply_chat_template(messages, {
    enable_thinking: false,
    add_generation_prompt: true,
  })

  const inputs = await processor(prompt, null, null, { add_special_tokens: false })
  const outputs = await model.generate({
    ...inputs,
    max_new_tokens: 64,
    do_sample: false,
  })

  const decoded = processor.batch_decode(
    (outputs as any).slice(null, [inputs.input_ids.dims.at(-1), null]),
    { skip_special_tokens: true },
  )
  response.value = decoded[0]?.trim() ?? ''

  question.value = ''
  isLoading.value = false
}
</script>

<template>
  <div>
    <h2>Debug</h2>
    <p>Your secret identity is {{ secretIdentity }}</p>
  </div>

  <h1>Am I ...?</h1>
  <blockquote v-html="response"></blockquote>
  <input type="text" v-model="question" :disabled="isLoading" />
  <button v-on:click="handleQuestion" :disabled="isLoading">Ask</button>
  <div v-if="isLoading && response === '...'" class="loading">
    <p>{{ loadingStatus }}</p>
    <div class="progress-bar">
      <div class="progress-fill" :style="{ width: loadingProgress + '%' }"></div>
    </div>
  </div>
</template>

<style scoped>
.loading {
  margin-top: 1rem;
}

.progress-bar {
  width: 100%;
  max-width: 400px;
  height: 12px;
  background: #e0e0e0;
  border-radius: 6px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: #4caf50;
  border-radius: 6px;
  transition: width 0.2s ease;
}
</style>
