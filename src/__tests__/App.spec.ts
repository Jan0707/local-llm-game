import { describe, it, expect } from 'vitest'
import { buildGamePrompt } from '@/stores/game'

describe('buildGamePrompt', () => {
  it('includes the secret identity and question', () => {
    const prompt = buildGamePrompt('Albert Einstein', 'Am I a scientist?')
    expect(prompt).toContain('Albert Einstein')
    expect(prompt).toContain('Am I a scientist?')
  })

  it('includes game rules', () => {
    const prompt = buildGamePrompt('Marie Curie', 'Am I alive?')
    expect(prompt).toContain('That is not a valid question!')
    expect(prompt).toContain('Yes')
    expect(prompt).toContain('No')
  })
})
