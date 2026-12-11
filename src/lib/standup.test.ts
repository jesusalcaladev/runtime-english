import { describe, expect, it } from 'vitest'
import { analyzeStandup } from './standup'

describe('standup drill', () => {
  it('marks a complete standup and scores it high', () => {
    const result = analyzeStandup(
      'Yesterday I shipped the login fix and reviewed two PRs. Today I will pair on the API migration. No blockers.',
    )
    expect(result.sections.every((section) => section.covered)).toBe(true)
    expect(result.structure).toBe(100)
    expect(result.score).toBeGreaterThanOrEqual(80)
    expect(result.missing).toEqual([])
  })

  it('flags the missing blockers section', () => {
    const result = analyzeStandup('Yesterday I fixed a bug. Today I will write tests.')
    expect(result.missing).toContain('Bloqueos')
    expect(result.tips.join(' ')).toContain('bloqueos')
    expect(result.structure).toBe(67)
  })

  it('coaches tenses', () => {
    const result = analyzeStandup(
      'Yesterday I work on the deploy. Today I review the logs. No blockers.',
    )
    expect(result.tips.join(' ')).toContain('pasado')
  })

  it('handles an empty answer', () => {
    const result = analyzeStandup('   ')
    expect(result.score).toBe(0)
    expect(result.words).toBe(0)
    expect(result.tips[0]).toContain('Escribe o dicta')
  })
})
