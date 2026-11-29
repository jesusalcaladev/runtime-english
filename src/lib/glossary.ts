import { GLOSSARY, type GlossaryEntry } from '../data/glossary'

export type { GlossaryEntry }

const INDEX = new Map<string, GlossaryEntry>()
for (const entry of GLOSSARY) INDEX.set(entry.term.toLowerCase(), entry)

const DOUBLED_END = /([b-df-hj-np-tv-z])\1$/

/** Minúsculas y sin puntuación; también quita el posesivo ('s). */
export function normalizeWord(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[^a-z'-]/g, '')
    .replace(/^[-']+|[-']+$/g, '')
}

/** Genera formas base posibles: deploys, deployed, deploying → deploy. */
function candidates(word: string): string[] {
  const out = new Set<string>([word])
  const add = (value: string) => {
    if (value.length > 1) out.add(value)
  }
  if (word.endsWith('ies')) add(`${word.slice(0, -3)}y`)
  if (word.endsWith('es')) add(word.slice(0, -2))
  if (word.endsWith('s')) add(word.slice(0, -1))
  if (word.endsWith('ing')) {
    const stem = word.slice(0, -3)
    add(stem)
    add(`${stem}e`)
    if (DOUBLED_END.test(stem)) add(stem.slice(0, -1))
  }
  if (word.endsWith('ed')) {
    const stem = word.slice(0, -2)
    add(stem)
    add(`${stem}e`)
    add(word.slice(0, -1))
    if (DOUBLED_END.test(stem)) add(stem.slice(0, -1))
  }
  return [...out]
}

export function lookupWord(raw: string): GlossaryEntry | null {
  const word = normalizeWord(raw)
  if (!word) return null
  for (const candidate of candidates(word)) {
    const entry = INDEX.get(candidate)
    if (entry) return entry
  }
  return null
}

export interface WordSegment {
  /** Texto exacto que se pinta, con su puntuación alrededor. */
  text: string
  entry: GlossaryEntry | null
}

export interface VocabularyScore {
  /** Palabras distintas del glosario que aparecen en el contenido. */
  total: number
  /** Cuántas de esas palabras están marcadas como conocidas. */
  known: number
  /** Porcentaje redondeado de palabras conocidas (0 si no hay vocabulario). */
  pct: number
}

/**
 * Puntúa un contenido con el vocabulario técnico que ya domina el alumno.
 * Es el equivalente al "% de palabras conocidas" de LingQ, pero solo con
 * términos del glosario para no inflar el número con palabras vacías.
 */
export function getVocabularyScore(
  texts: Iterable<string>,
  knownWords: Record<string, number>,
): VocabularyScore {
  const terms = new Set<string>()
  for (const text of texts) {
    for (const segment of splitGlossaryWords(text)) {
      if (segment.entry) terms.add(segment.entry.term)
    }
  }
  let known = 0
  for (const term of terms) {
    if (knownWords[term]) known += 1
  }
  return {
    total: terms.size,
    known,
    pct: terms.size === 0 ? 0 : Math.round((known / terms.size) * 100),
  }
}

/**
 * Divide una frase en segmentos listos para renderizar: las palabras del
 * glosario quedan separables de los espacios y los signos de puntuación.
 */
export function splitGlossaryWords(text: string): WordSegment[] {
  const segments: WordSegment[] = []
  for (const token of text.split(/(\s+)/)) {
    if (!token) continue
    if (/^\s+$/.test(token)) {
      segments.push({ text: token, entry: null })
      continue
    }
    const match = token.match(/^([^\p{L}]*)([\p{L}][\p{L}'’-]*)([^\p{L}]*)$/u)
    if (!match) {
      segments.push({ text: token, entry: null })
      continue
    }
    const [, leading, word, trailing] = match
    const entry = lookupWord(word)
    if (!entry) {
      segments.push({ text: token, entry: null })
      continue
    }
    if (leading) segments.push({ text: leading, entry: null })
    segments.push({ text: word, entry })
    if (trailing) segments.push({ text: trailing, entry: null })
  }
  return segments
}
