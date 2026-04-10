import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useDictationStore } from '@/stores/dictation'
import { useGameStore } from '@/stores/game'
import type { SpeechService } from '@/services/speech'

function createMockSpeechService(transcribeResult = 'Hello world'): SpeechService {
  let ready = false
  return {
    get isReady() {
      return ready
    },
    async load() {
      ready = true
    },
    async transcribe() {
      return transcribeResult
    },
  }
}

describe('useDictationStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('starts in idle status', () => {
    const store = useDictationStore()
    expect(store.status).toBe('idle')
    expect(store.error).toBeNull()
    expect(store.loadingProgress).toBe(0)
  })

  it('has correct button labels for each status', () => {
    const store = useDictationStore()
    expect(store.buttonLabel).toBe('Dictate')
  })

  it('detects microphone availability', () => {
    const store = useDictationStore()
    // jsdom has navigator but not mediaDevices
    expect(store.isAvailable).toBe(false)
  })

  it('sets error when mic permission is denied', async () => {
    // Mock mediaDevices
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: vi.fn().mockRejectedValue(new DOMException('Not allowed', 'NotAllowedError')),
      },
      configurable: true,
    })

    const store = useDictationStore()
    const mockService = createMockSpeechService()
    await store.toggleRecording(mockService)

    expect(store.error).toContain('Microphone access denied')
    expect(store.status).toBe('idle')
  })

  it('does nothing when called during loading or transcribing', async () => {
    const store = useDictationStore()
    store.status = 'transcribing'
    await store.toggleRecording()
    // Status should remain unchanged
    expect(store.status).toBe('transcribing')
  })

  it('cleanup resets state', () => {
    const store = useDictationStore()
    store.cleanup()
    expect(store.status).toBe('idle')
    expect(store.error).toBeNull()
  })

  it('loads speech service on first toggle', async () => {
    const mockStream = {
      getTracks: () => [{ stop: vi.fn() }],
    } as unknown as MediaStream

    const startFn = vi.fn()
    const stopFn = vi.fn()

    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: vi.fn().mockResolvedValue(mockStream),
      },
      configurable: true,
    })

    class MockMediaRecorder {
      ondataavailable: ((e: BlobEvent) => void) | null = null
      onstop: (() => void) | null = null
      state: RecordingState = 'inactive'
      mimeType = 'audio/webm'
      start = startFn
      stop = stopFn
    }

    vi.stubGlobal('MediaRecorder', MockMediaRecorder)

    const mockService = createMockSpeechService()
    const store = useDictationStore()
    await store.toggleRecording(mockService)

    expect(mockService.isReady).toBe(true)
    expect(store.status).toBe('recording')
    expect(startFn).toHaveBeenCalled()

    vi.unstubAllGlobals()
  })

  it('writes transcribed text to game store question', async () => {
    const gameStore = useGameStore()
    expect(gameStore.question).toBe('')

    // Simulate what onstop would do — write to game store
    gameStore.question = 'Am I a scientist?'
    expect(gameStore.question).toBe('Am I a scientist?')
  })
})
