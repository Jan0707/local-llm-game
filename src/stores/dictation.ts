import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { createSpeechService, type SpeechService } from '@/services/speech'
import type { ProgressInfo } from '@/services/llm'
import { useGameStore } from '@/stores/game'

export type DictationStatus = 'idle' | 'loading' | 'recording' | 'transcribing'

const BUTTON_LABELS: Record<DictationStatus, string> = {
  idle: 'Dictate',
  loading: 'Loading speech model',
  recording: 'Stop',
  transcribing: 'Transcribing...',
}

async function resampleTo16kHz(audioBuffer: AudioBuffer): Promise<Float32Array> {
  if (audioBuffer.sampleRate === 16000 && audioBuffer.numberOfChannels === 1) {
    return audioBuffer.getChannelData(0)
  }

  const duration = audioBuffer.duration
  const offlineCtx = new OfflineAudioContext(1, Math.ceil(duration * 16000), 16000)
  const source = offlineCtx.createBufferSource()
  source.buffer = audioBuffer
  source.connect(offlineCtx.destination)
  source.start()
  const resampled = await offlineCtx.startRendering()
  return resampled.getChannelData(0)
}

export const useDictationStore = defineStore('dictation', () => {
  const status = ref<DictationStatus>('idle')
  const error = ref<string | null>(null)
  const loadingProgress = ref(0)

  let service: SpeechService | null = null
  let mediaRecorder: MediaRecorder | null = null
  let audioChunks: Blob[] = []
  let stream: MediaStream | null = null

  const isAvailable = computed(() => typeof navigator !== 'undefined' && !!navigator.mediaDevices)
  const buttonLabel = computed(() => BUTTON_LABELS[status.value])

  async function ensureService(speechService?: SpeechService): Promise<void> {
    if (service?.isReady) return

    service = speechService ?? createSpeechService()
    status.value = 'loading'
    loadingProgress.value = 0

    await service.load((info: ProgressInfo) => {
      if (info.status === 'progress_total' && info.progress !== undefined) {
        loadingProgress.value = Math.round(info.progress)
      }
    })
  }

  async function startRecording(): Promise<void> {
    error.value = null

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      error.value = 'Microphone access denied. Please allow microphone permissions.'
      status.value = 'idle'
      return
    }

    audioChunks = []
    mediaRecorder = new MediaRecorder(stream)

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) audioChunks.push(event.data)
    }

    mediaRecorder.onstop = async () => {
      status.value = 'transcribing'
      releaseStream()

      try {
        const blob = new Blob(audioChunks, { type: mediaRecorder?.mimeType ?? 'audio/webm' })
        const arrayBuffer = await blob.arrayBuffer()
        const audioCtx = new AudioContext()
        const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer)
        await audioCtx.close()

        const float32 = await resampleTo16kHz(audioBuffer)
        const text = await service!.transcribe(float32)

        if (text) {
          const gameStore = useGameStore()
          gameStore.question = text
          gameStore.askQuestion()
        }
      } catch (e) {
        error.value = `Transcription failed: ${e instanceof Error ? e.message : 'Unknown error'}`
      }

      status.value = 'idle'
    }

    status.value = 'recording'
    mediaRecorder.start()
  }

  function stopRecording(): void {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop()
    }
  }

  function releaseStream(): void {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop())
      stream = null
    }
  }

  async function toggleRecording(speechService?: SpeechService): Promise<void> {
    if (status.value === 'recording') {
      stopRecording()
      return
    }

    if (status.value !== 'idle') return

    try {
      await ensureService(speechService)
      await startRecording()
    } catch (e) {
      error.value = `Failed to load speech model: ${e instanceof Error ? e.message : 'Unknown error'}`
      status.value = 'idle'
    }
  }

  function cleanup(): void {
    stopRecording()
    releaseStream()
    status.value = 'idle'
    error.value = null
  }

  return {
    status,
    error,
    loadingProgress,
    isAvailable,
    buttonLabel,
    toggleRecording,
    cleanup,
  }
})
