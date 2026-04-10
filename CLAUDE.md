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
- **Pinia** for game state (stores in `src/stores/`)
- **Vue Router** for navigation (configured in `src/router/index.ts`, no routes yet)
- **Hugging Face Transformers** for local LLM inference — pipeline is loaded client-side, not via API calls
- Path alias `@/` → `src/`

## Code Style

- Prettier: 100 char line width, single quotes, no semicolons
- TypeScript: strict mode with `noUncheckedIndexedAccess`
- Linting: oxlint handles correctness rules (errors); eslint handles the rest
