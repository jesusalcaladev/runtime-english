import { describe, expect, it } from 'vitest'
import { GLOSSARY } from '../data/glossary'
import { getVocabularyScore, lookupWord, normalizeWord, splitGlossaryWords } from './glossary'

describe('glossary', () => {
  it('finds base forms ignoring case and punctuation', () => {
    expect(lookupWord('Deploy')).toMatchObject({ term: 'deploy' })
    expect(lookupWord('merge,')).toMatchObject({ term: 'merge' })
    expect(lookupWord('"review"')).toMatchObject({ term: 'review' })
  })

  it('resolves common inflections', () => {
    expect(lookupWord('deployed')).toMatchObject({ term: 'deploy' })
    expect(lookupWord('deploying')).toMatchObject({ term: 'deploy' })
    expect(lookupWord('merges')).toMatchObject({ term: 'merge' })
    expect(lookupWord('shipped')).toMatchObject({ term: 'ship' })
    expect(lookupWord('queries')).toMatchObject({ term: 'query' })
  })

  it('returns null for words outside the glossary', () => {
    expect(lookupWord('banana')).toBeNull()
    expect(lookupWord('')).toBeNull()
    expect(normalizeWord("team's")).toBe('team')
  })

  it('splits a line keeping punctuation and spacing untouched', () => {
    const segments = splitGlossaryWords('We shipped the feature, then reverted it.')
    expect(segments.map((segment) => segment.text).join('')).toBe(
      'We shipped the feature, then reverted it.',
    )
    const words = segments.filter((segment) => segment.entry).map((segment) => segment.text)
    expect(words).toEqual(['shipped', 'feature', 'reverted'])
    expect(segments.find((segment) => segment.text === ',')?.entry).toBeNull()
  })

  it('scores how much of the technical vocabulary is already known', () => {
    const texts = ['We deploy the feature.', 'Then we rollback the deploy.']
    expect(getVocabularyScore(texts, {})).toEqual({ total: 3, known: 0, pct: 0 })
    expect(getVocabularyScore(texts, { deploy: 1 })).toEqual({ total: 3, known: 1, pct: 33 })
    expect(getVocabularyScore(texts, { deploy: 1, feature: 1 })).toEqual({
      total: 3,
      known: 2,
      pct: 67,
    })
    expect(getVocabularyScore(texts, { deploy: 1, feature: 1, rollback: 1 }).pct).toBe(100)
    expect(getVocabularyScore([], { deploy: 1 })).toEqual({ total: 0, known: 0, pct: 0 })
  })

  it('keeps every glossary term unique', () => {
    const terms = GLOSSARY.map((entry) => entry.term)
    expect(new Set(terms).size).toBe(terms.length)
  })
})
