import { AutoProcessor, Gemma4ForConditionalGeneration } from '@huggingface/transformers'
import { env as ortEnv } from 'onnxruntime-web/webgpu'

const MODEL_ID = 'onnx-community/gemma-4-E2B-it-ONNX'
const MAX_NEW_TOKENS = 64

// Workaround for https://github.com/huggingface/transformers.js/issues/1604
// On Safari, transformers.js loads non-asyncify ORT WASM binaries, which lack
// JSEP support and crash with "webgpuInit is not a function" when device:'webgpu'
// is requested. We override wasmPaths to use the asyncify build (which has JSEP).
function isSafari(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  const vendor = navigator.vendor ?? ''
  return (
    vendor.includes('Apple') &&
    !/CriOS|FxiOS|EdgiOS|OPiOS|mercury|brave/i.test(ua) &&
    !ua.includes('Chrome') &&
    !ua.includes('Android')
  )
}

function applySafariWebGpuWorkaround(): void {
  const ortVersion = ortEnv.versions?.web
  if (!ortVersion) return

  const prefix = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ortVersion}/dist/`
  ortEnv.wasm.wasmPaths = {
    mjs: `${prefix}ort-wasm-simd-threaded.asyncify.mjs`,
    wasm: `${prefix}ort-wasm-simd-threaded.asyncify.wasm`,
  }
}

export type ProgressInfo = {
  status: string
  progress?: number
  file?: string
}

export type ProgressCallback = (info: ProgressInfo) => void

export interface LlmService {
  load(onProgress: ProgressCallback): Promise<void>
  ask(prompt: string): Promise<string>
  readonly isReady: boolean
}

class GemmaLlmService implements LlmService {
  private processor: Awaited<ReturnType<typeof AutoProcessor.from_pretrained>> | null = null
  private model: InstanceType<typeof Gemma4ForConditionalGeneration> | null = null

  get isReady(): boolean {
    return this.processor !== null && this.model !== null
  }

  async load(onProgress: ProgressCallback): Promise<void> {
    const progressCallback = onProgress as (info: Record<string, unknown>) => void
    const safari = isSafari()

    if (safari) applySafariWebGpuWorkaround()

    try {
      ;[this.processor, this.model] = await Promise.all([
        AutoProcessor.from_pretrained(MODEL_ID, { progress_callback: progressCallback }),
        Gemma4ForConditionalGeneration.from_pretrained(MODEL_ID, {
          dtype: 'q4f16',
          device: 'webgpu',
          progress_callback: progressCallback,
        }) as Promise<InstanceType<typeof Gemma4ForConditionalGeneration>>,
      ])
    } catch (error) {
      if (!safari) throw error

      console.warn('WebGPU failed on Safari, falling back to WASM backend:', error)
      onProgress({ status: 'initiate', file: 'cpu-fallback' })

      ;[this.processor, this.model] = await Promise.all([
        AutoProcessor.from_pretrained(MODEL_ID, { progress_callback: progressCallback }),
        Gemma4ForConditionalGeneration.from_pretrained(MODEL_ID, {
          dtype: 'q4f16',
          device: 'wasm',
          progress_callback: progressCallback,
        }) as Promise<InstanceType<typeof Gemma4ForConditionalGeneration>>,
      ])
    }
  }

  async ask(prompt: string): Promise<string> {
    if (!this.processor || !this.model) {
      throw new Error('Model not loaded. Call load() first.')
    }

    const messages = [
      {
        role: 'user',
        content: [{ type: 'text', text: prompt }],
      },
    ]

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tokenized = (this.processor as any).apply_chat_template(messages, {
      enable_thinking: false,
      add_generation_prompt: true,
    })

    const inputs = await this.processor(tokenized, null, null, { add_special_tokens: false })
    const outputs = await this.model.generate({
      ...inputs,
      max_new_tokens: MAX_NEW_TOKENS,
      do_sample: false,
    })

    const decoded = this.processor.batch_decode(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (outputs as any).slice(null, [inputs.input_ids.dims.at(-1), null]),
      { skip_special_tokens: true },
    )

    return decoded[0]?.trim() ?? ''
  }
}

export function createLlmService(): LlmService {
  return new GemmaLlmService()
}
