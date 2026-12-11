import { describe, expect, it } from 'vitest'
import { getPronunciationTips } from './pronunciation'

describe('pronunciation tips', () => {
  it('explains common spelling traps', () => {
    expect(getPronunciationTips(['worked'])[0]?.tip).toContain('-ed')
    expect(getPronunciationTips(['think'])[0]?.tip).toContain('th')
    expect(getPronunciationTips(['very'])[0]?.tip).toContain('labio')
    expect(getPronunciationTips(['attention'])[0]?.tip).toContain('/shən/')
  })

  it('deduplicates, limits and ignores words without a rule', () => {
    const tips = getPronunciationTips(['worked', 'worked', 'tests', 'think', 'very'])
    expect(tips).toHaveLength(3)
    expect(new Set(tips.map((tip) => tip.word)).size).toBe(3)
    expect(getPronunciationTips(['cat', 'dog'])).toEqual([])
    expect(getPronunciationTips([''])).toEqual([])
  })
})
