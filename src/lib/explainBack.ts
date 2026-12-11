export interface ExplainConcept {
  term: string
  hint?: string
}

export interface ExplainResult {
  covered: string[]
  missing: string[]
  pct: number
}

const STOPWORDS = new Set([
  'the',
  'a',
  'an',
  'to',
  'of',
  'in',
  'on',
  'for',
  'and',
  'or',
  'is',
  'are',
  'it',
  'this',
  'that',
  'with',
  'your',
  'you',
  'my',
])

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function mentions(text: string, term: string): boolean {
  const needle = normalize(term)
  if (!needle) return false
  if (text.includes(needle)) return true
  // Multi-word chunks also count when most of their meaningful words appear
  // (e.g. "rollback" covering "roll back").
  const words = needle.split(' ').filter((word) => word.length > 2 && !STOPWORDS.has(word))
  if (words.length === 0) return text.includes(needle)
  const hits = words.filter((word) => text.includes(word)).length
  return hits >= Math.ceil(words.length * 0.6)
}

/**
 * Heuristic coverage of the lesson's key concepts in a free explanation. It is
 * feedback, not a grade: it only says which ideas were mentioned.
 */
export function evaluateExplanation(input: string, concepts: ExplainConcept[]): ExplainResult {
  const text = normalize(input)
  const covered: string[] = []
  const missing: string[] = []
  for (const concept of concepts) {
    if (mentions(text, concept.term)) covered.push(concept.term)
    else missing.push(concept.term)
  }
  return {
    covered,
    missing,
    pct: concepts.length === 0 ? 0 : Math.round((covered.length / concepts.length) * 100),
  }
}
