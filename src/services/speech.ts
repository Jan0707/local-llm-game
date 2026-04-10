import {
  AutomaticSpeechRecognitionPipeline,
  pipeline,
  type PipelineType,
} from '@huggingface/transformers'
import type { ProgressCallback } from '@/services/llm'

const MODEL_ID = 'onnx-community/whisper-tiny.en'

export interface SpeechService {
  load(onProgress: ProgressCallback): Promise<void>
  transcribe(audio: Float32Array): Promise<string>
  readonly isReady: boolean
}

class WhisperSpeechService implements SpeechService {
  private asr: AutomaticSpeechRecognitionPipeline | null = null

  get isReady(): boolean {
    return this.asr !== null
  }

  async load(onProgress: ProgressCallback): Promise<void> {
    const result = await pipeline('automatic-speech-recognition' as PipelineType, MODEL_ID, {
      dtype: 'q4' as const,
      device: 'webgpu' as const,
      progress_callback: onProgress as (info: Record<string, unknown>) => void,
    })
    this.asr = result as AutomaticSpeechRecognitionPipeline
  }

  async transcribe(audio: Float32Array): Promise<string> {
    if (!this.asr) {
      throw new Error('Speech model not loaded. Call load() first.')
    }

    const result = await this.asr(audio)
    const output = Array.isArray(result) ? result[0] : result
    return (output?.text ?? '').trim()
  }
}

export function createSpeechService(): SpeechService {
  return new WhisperSpeechService()
}
