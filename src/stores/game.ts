import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { createLlmService, type LlmService, type ProgressInfo } from '@/services/llm'

export function buildGamePrompt(secretIdentity: string, question: string): string {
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

export const useGameStore = defineStore('game', () => {
  const secretIdentity = ref('Albert Einstein')
  const question = ref('')
  const response = ref('...')
  const isModelLoading = ref(true)
  const isThinking = ref(false)
  const loadingProgress = ref(0)
  const loadingStatus = ref('Initializing...')

  const isBusy = computed(() => isModelLoading.value || isThinking.value)

  let service: LlmService | null = null

  async function initModel(llmService?: LlmService) {
    service = llmService ?? createLlmService()

    await service.load((info: ProgressInfo) => {
      if (info.status === 'progress_total' && info.progress !== undefined) {
        loadingProgress.value = Math.round(info.progress)
        loadingStatus.value = `Downloading model... ${loadingProgress.value}%`
      } else if (info.status === 'initiate' && info.file) {
        loadingStatus.value = `Loading ${info.file}...`
      }
    })

    isModelLoading.value = false
    response.value = 'Ask me a yes/no question!'
  }

  async function askQuestion() {
    if (!service || isBusy.value || !question.value.trim()) return

    isThinking.value = true
    response.value = 'Thinking...'

    const prompt = buildGamePrompt(secretIdentity.value, question.value)
    response.value = await service.ask(prompt)

    question.value = ''
    isThinking.value = false
  }

  return {
    secretIdentity,
    question,
    response,
    isModelLoading,
    isThinking,
    loadingProgress,
    loadingStatus,
    isBusy,
    initModel,
    askQuestion,
  }
})
