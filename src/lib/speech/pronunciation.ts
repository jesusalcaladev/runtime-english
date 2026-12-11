export interface PronunciationTip {
  word: string
  tip: string
}

const RULES: { match: RegExp; tip: string }[] = [
  {
    match: /ed$/,
    tip: 'La -ed final: /t/ tras sonido sordo (worked), /d/ tras sonoro (played) y /ɪd/ tras t/d (started).',
  },
  {
    match: /th/,
    tip: 'th: lengua entre los dientes, sin vibrar en think y vibrante en this.',
  },
  {
    match: /v/,
    tip: 'v: labio inferior contra los dientes, sin explotar como la b (very ≠ berry).',
  },
  {
    match: /sh/,
    tip: 'sh: un solo sonido suave, como en ship.',
  },
  {
    match: /tion$/,
    tip: '-tion suena /shən/, no /ti-on/.',
  },
  {
    match: /ough/,
    tip: 'ough cambia de sonido: through /uː/, though /oʊ/, tough /ʌf/.',
  },
  {
    match: /ch/,
    tip: 'ch: /tʃ/ en check, /k/ en technical y /ʃ/ en machine.',
  },
  {
    match: /^(?:kn|wr|ps|mb)/,
    tip: 'Letra muda al inicio: know /n/, write /r/, psychology /s/.',
  },
  {
    match: /s$/,
    tip: 'La -s final suena /s/ tras sordo y /z/ tras sonoro (tests, bugs).',
  },
]

/**
 * Short, rule-based coaching for the words the recognizer missed. It never
 * claims to grade phonetics: it only points at spelling patterns that commonly
 * trip Spanish speakers.
 */
export function getPronunciationTips(words: string[], limit = 3): PronunciationTip[] {
  const tips: PronunciationTip[] = []
  const seen = new Set<string>()
  for (const raw of words) {
    const word = raw.toLowerCase().replace(/[^a-z']/g, '')
    if (!word || seen.has(word)) continue
    const rule = RULES.find((candidate) => candidate.match.test(word))
    if (!rule) continue
    seen.add(word)
    tips.push({ word: raw, tip: rule.tip })
    if (tips.length >= limit) break
  }
  return tips
}
