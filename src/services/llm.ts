import {
  AutoModelForCausalLM,
  AutoProcessor,
  AutoTokenizer,
  Gemma4ForConditionalGeneration,
} from '@huggingface/transformers'
import { env as ortEnv } from 'onnxruntime-web/webgpu'

const DESKTOP_MODEL_ID = 'onnx-community/gemma-4-E2B-it-ONNX'
const MOBILE_MODEL_ID = 'onnx-community/gemma-3-1b-it-ONNX-GQA'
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

function isMobile(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  // iPadOS reports as Mac desktop, so also check touch points
  const isIPadOS =
    navigator.platform === 'MacIntel' && (navigator.maxTouchPoints ?? 0) > 1
  return /iPhone|iPad|iPod|Android|Mobile/i.test(ua) || isIPadOS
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

class GemmaDesktopLlmService implements LlmService {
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
        AutoProcessor.from_pretrained(DESKTOP_MODEL_ID, { progress_callback: progressCallback }),
        Gemma4ForConditionalGeneration.from_pretrained(DESKTOP_MODEL_ID, {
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
        AutoProcessor.from_pretrained(DESKTOP_MODEL_ID, { progress_callback: progressCallback }),
        Gemma4ForConditionalGeneration.from_pretrained(DESKTOP_MODEL_ID, {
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

class GemmaMobileLlmService implements LlmService {
  private tokenizer: Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>> | null = null
  private model: Awaited<ReturnType<typeof AutoModelForCausalLM.from_pretrained>> | null = null

  get isReady(): boolean {
    return this.tokenizer !== null && this.model !== null
  }

  async load(onProgress: ProgressCallback): Promise<void> {
    const progressCallback = onProgress as (info: Record<string, unknown>) => void
    const safari = isSafari()

    if (safari) applySafariWebGpuWorkaround()

    try {
      ;[this.tokenizer, this.model] = await Promise.all([
        AutoTokenizer.from_pretrained(MOBILE_MODEL_ID, { progress_callback: progressCallback }),
        AutoModelForCausalLM.from_pretrained(MOBILE_MODEL_ID, {
          dtype: 'q4f16',
          device: 'webgpu',
          progress_callback: progressCallback,
        }),
      ])
    } catch (error) {
      if (!safari) throw error

      console.warn('WebGPU failed on Safari, falling back to WASM backend:', error)
      onProgress({ status: 'initiate', file: 'cpu-fallback' })

      ;[this.tokenizer, this.model] = await Promise.all([
        AutoTokenizer.from_pretrained(MOBILE_MODEL_ID, { progress_callback: progressCallback }),
        AutoModelForCausalLM.from_pretrained(MOBILE_MODEL_ID, {
          dtype: 'q4f16',
          device: 'wasm',
          progress_callback: progressCallback,
        }),
      ])
    }
  }

  async ask(prompt: string): Promise<string> {
    if (!this.tokenizer || !this.model) {
      throw new Error('Model not loaded. Call load() first.')
    }

    const messages = [{ role: 'user', content: prompt }]

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const inputs = (this.tokenizer as any).apply_chat_template(messages, {
      add_generation_prompt: true,
      return_dict: true,
    })

    const outputs = await this.model.generate({
      ...inputs,
      max_new_tokens: MAX_NEW_TOKENS,
      do_sample: false,
    })

    const decoded = this.tokenizer.batch_decode(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (outputs as any).slice(null, [inputs.input_ids.dims.at(-1), null]),
      { skip_special_tokens: true },
    )

    return decoded[0]?.trim() ?? ''
  }
}

export function createLlmService(): LlmService {
  return isMobile() ? new GemmaMobileLlmService() : new GemmaDesktopLlmService()
}
