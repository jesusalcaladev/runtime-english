import { describe, expect, it } from 'vitest'
import { evaluateExplanation } from './explainBack'

const concepts = [{ term: 'set up' }, { term: 'roll back' }, { term: 'deploy' }]

describe('explain back', () => {
  it('covers concepts regardless of case or accents', () => {
    const result = evaluateExplanation('First I SET UP the environment, then we deploy.', concepts)
    expect(result.covered).toEqual(['set up', 'deploy'])
    expect(result.missing).toEqual(['roll back'])
    expect(result.pct).toBe(67)
  })

  it('accepts joined spellings for multi-word chunks', () => {
    expect(evaluateExplanation('We rollback the release.', concepts).covered).toContain('roll back')
  })

  it('handles empty input and concepts', () => {
    expect(evaluateExplanation('', concepts)).toMatchObject({ covered: [], pct: 0 })
    expect(evaluateExplanation('anything', [])).toMatchObject({ covered: [], pct: 0 })
  })
})
