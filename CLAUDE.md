# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

"Am I ...?" — a guessing game where a player discovers a hidden identity (personality/character/animal/object) by asking yes/no questions. The LLM runs **client-side** via Hugging Face Transformers (`@huggingface/transformers`) using WebGPU (with 4-bit quantization). Score = number of questions asked; invalid questions (non-yes/no) are rejected.

## Commands

```bash
npm run dev          # Start Vite dev server
npm run build        # Type-check + bundle
npm run test:unit    # Run Vitest unit tests
npm run lint         # Run oxlint + eslint (both with auto-fix)
npm run format       # Prettier format src/
```

To run a single test file: `npx vitest run src/__tests__/App.spec.ts`

## Architecture

- **Vue 3** with `<script setup>` Composition API throughout
- **Pinia** for game state (`src/stores/game.ts` — question, response, loading/thinking state)
- **LLM Service** (`src/services/llm.ts`) — wraps Gemma 4 E2B (`onnx-community/gemma-4-E2B-it-ONNX`) via `Gemma4ForConditionalGeneration` + `AutoProcessor`, runs client-side on WebGPU with q4f16 quantization. Exposes `LlmService` interface + `createLlmService()` factory for testability.
- **Components**: `GameBoard.vue` (input + response), `ModelLoader.vue` (download progress bar), `DebugPanel.vue` (hidden by default, triple-tap title to toggle)
- **Vue Router** configured in `src/router/index.ts`, no routes yet
- Path alias `@/` → `src/`

## Code Style

- Prettier: 100 char line width, single quotes, no semicolons
- TypeScript: strict mode with `noUncheckedIndexedAccess`
- Linting: oxlint handles correctness rules (errors); eslint handles the rest
