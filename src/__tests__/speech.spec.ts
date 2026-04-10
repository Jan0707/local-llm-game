import { describe, it, expect } from 'vitest'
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
      if (!ready) throw new Error('Not loaded')
      return transcribeResult
    },
  }
}

describe('SpeechService interface', () => {
  it('is not ready before load', () => {
    const service = createMockSpeechService()
    expect(service.isReady).toBe(false)
  })

  it('is ready after load', async () => {
    const service = createMockSpeechService()
    await service.load(() => {})
    expect(service.isReady).toBe(true)
  })

  it('transcribes audio after loading', async () => {
    const service = createMockSpeechService('Am I a scientist?')
    await service.load(() => {})
    const result = await service.transcribe(new Float32Array(16000))
    expect(result).toBe('Am I a scientist?')
  })

  it('throws when transcribing before load', async () => {
    const service = createMockSpeechService()
    await expect(service.transcribe(new Float32Array(16000))).rejects.toThrow('Not loaded')
  })
})
