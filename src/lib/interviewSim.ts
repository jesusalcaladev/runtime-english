import { GLOSSARY } from '../data/glossary'

export interface InterviewPrompt {
  id: string
  prompt: string
  type: string
  reference?: string
  sessionTitle: string
  sessionSlug: string
}

export interface DeliveryMetrics {
  words: number
  seconds: number
  wpm: number
  /** Fillers per 100 words. */
  fillerRate: number
  score: number
}

export interface RubricScores {
  clarity: number
  star: number
  vocabulary: number
  length: number
  /** Only present when the answer was spoken (STT duration available). */
  delivery?: number
  total: number
}

export type RubricKey = 'clarity' | 'star' | 'vocabulary' | 'length'

export interface RubricTip {
  key: RubricKey
  label: string
  score: number
  tip: string
}

export interface InterviewAnswer {
  promptId: string
  answer: string
  seconds: number
  skipped: boolean
  delivery?: DeliveryMetrics
}

export interface InterviewSessionRef {
  slug: string
  title: string
}

export interface InterviewRecommendation {
  slug: string
  title: string
  reason: string
}

export interface InterviewReport {
  score: number
  answered: number
  total: number
  averageSeconds: number
  dimensions: Record<RubricKey, number>
  delivery: { score: number; wpm: number; fillerRate: number; samples: number } | null
  tips: RubricTip[]
  recommendations: InterviewRecommendation[]
  perQuestion: {
    prompt: InterviewPrompt
    answer: string
    scores: RubricScores
    star: StarBreakdown
    seconds: number
    delivery?: DeliveryMetrics
  }[]
}

const DIMENSION_LABELS: Record<RubricKey, string> = {
  clarity: 'Claridad',
  star: 'Estructura',
  vocabulary: 'Vocabulario técnico',
  length: 'Longitud',
}

const FILLERS = [
  'um',
  'uh',
  'erm',
  'like',
  'you know',
  'basically',
  'actually',
  'kind of',
  'sort of',
  'literally',
  'o sea',
  'pues',
]

const STAR_CUES = {
  context:
    /\b(when|at the time|last (week|month|year)|the (problem|issue|goal|task|team|project|bug)|we needed|we had to|in my (last|previous)|during)\b/,
  action:
    /\b(i (built|wrote|rewrote|fixed|decided|led|moved|changed|implemented|designed|debugged|migrated|reviewed|proposed|coordinated|owned|paired|tested|refactored|shipped|profiled|added|optimized|reduced|improved|investigated|analyzed|created|set up|rolled out|automated|monitored|mentored|presented|negotiated|resolved|tuned|split|merged|deployed))\b/,
  result:
    /\b(as a result|so that|which (reduced|improved|cut|saved|unblocked)|we shipped|the result|the impact|reduced|improved|faster|from \d+ to \d+|\d+ ?%)\b/,
}

/** Which STAR parts an answer actually contains. */
export interface StarBreakdown {
  context: boolean
  action: boolean
  result: boolean
  score: number
}

export function getStarBreakdown(text: string): StarBreakdown {
  const normalized = normalize(text)
  const context = STAR_CUES.context.test(normalized)
  const action = STAR_CUES.action.test(normalized)
  const result = STAR_CUES.result.test(normalized)
  const hits = [context, action, result].filter(Boolean).length
  return { context, action, result, score: clamp((hits / 3) * 100) }
}

/** Extra dev terms beyond the curated glossary. */
const EXTRA_TERMS = [
  'api',
  'bug',
  'code',
  'test',
  'data',
  'user',
  'team',
  'server',
  'database',
  'performance',
  'security',
  'design',
  'deploy',
  'review',
  'feature',
  'release',
  'log',
  'error',
  'cache',
  'queue',
]

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function words(value: string): string[] {
  return value
    .trim()
    .split(/\s+/)
    .filter((word) => /[a-z0-9]/i.test(word))
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)))
}

/** Deterministic-ish selection: shuffle a copy and take the first `count`. */
export function pickInterviewPrompts(
  pool: InterviewPrompt[],
  count: number,
  random: () => number = Math.random,
): InterviewPrompt[] {
  const unique: InterviewPrompt[] = []
  const seen = new Set<string>()
  for (const prompt of pool) {
    const key = normalize(prompt.prompt)
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(prompt)
  }
  const copy = [...unique]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, Math.max(0, count))
}

/** Count of filler words in a piece of text. */
function countFillers(text: string): number {
  const normalized = normalize(text)
  return FILLERS.reduce((sum, filler) => {
    const matches = normalized.match(new RegExp(`\\b${filler}\\b`, 'g'))
    return sum + (matches?.length ?? 0)
  }, 0)
}

/**
 * Speaking delivery from the existing STT output: words per minute (ideal
 * interview pace 110-160) and filler rate. Returns null without real speech
 * duration so typed answers are never penalized.
 */
export function scoreDelivery(
  transcript: string,
  speechDurationMs?: number,
): DeliveryMetrics | null {
  const count = words(transcript).length
  const seconds = (speechDurationMs ?? 0) / 1000
  if (count === 0 || seconds <= 0) return null

  const wpm = Math.round((count / seconds) * 60)
  const fillerRate = Math.round((countFillers(transcript) / count) * 100)
  const paceScore =
    wpm < 90 ? Math.round((wpm / 90) * 70) : wpm <= 170 ? 100 : Math.max(40, 100 - (wpm - 170) / 2)
  const fillerScore = Math.max(0, 100 - fillerRate * 12)
  return {
    words: count,
    seconds: Math.round(seconds * 10) / 10,
    wpm,
    fillerRate,
    score: clamp(paceScore * 0.6 + fillerScore * 0.4),
  }
}

export function scoreInterviewAnswer(
  answer: string,
  delivery?: DeliveryMetrics | null,
): RubricScores {
  const text = answer.trim()
  const tokens = words(text)
  const wordCount = tokens.length
  if (wordCount === 0) {
    return { clarity: 0, star: 0, vocabulary: 0, length: 0, total: 0 }
  }

  const normalized = normalize(text)

  // Clarity: readable sentences, no filler avalanche, actual punctuation.
  const sentences = text
    .split(/[.!?]+/)
    .map((sentence) => words(sentence).length)
    .filter((length) => length > 0)
  const averageSentence =
    sentences.length === 0 ? wordCount : sentences.reduce((sum, n) => sum + n, 0) / sentences.length
  const fillerCount = FILLERS.reduce((sum, filler) => {
    const matches = normalized.match(new RegExp(`\\b${filler}\\b`, 'g'))
    return sum + (matches?.length ?? 0)
  }, 0)
  let clarity = 100
  clarity -= Math.min(25, Math.max(0, averageSentence - 20) * 2)
  clarity -= Math.min(30, fillerCount * 8)
  if (!/[.!?]$/.test(text)) clarity -= 5
  if (text === text.toUpperCase() && wordCount > 3) clarity -= 10
  clarity = clamp(clarity)

  // STAR: context, action and result cues.
  const star = getStarBreakdown(text).score

  // Technical vocabulary: distinct glossary/dev terms actually used.
  const terms = [...GLOSSARY.map((entry) => entry.term), ...EXTRA_TERMS]
  let distinct = 0
  for (const term of terms) {
    const needle = normalize(term)
    if (!needle) continue
    const pattern = new RegExp(`\\b${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`)
    if (pattern.test(normalized)) distinct += 1
  }
  const vocabulary = clamp((distinct / 5) * 100)

  // Length: an interview answer of 35-110 words is the sweet spot.
  const length =
    wordCount >= 35 && wordCount <= 110
      ? 100
      : wordCount < 35
        ? clamp((wordCount / 35) * 100)
        : clamp(100 - (wordCount - 110) / 2)

  // Spoken answers also weigh delivery; typed ones keep the original rubric.
  const total = delivery
    ? clamp(clarity * 0.2 + star * 0.3 + vocabulary * 0.15 + length * 0.15 + delivery.score * 0.2)
    : clamp(clarity * 0.25 + star * 0.35 + vocabulary * 0.2 + length * 0.2)
  return {
    clarity,
    star,
    vocabulary,
    length,
    ...(delivery ? { delivery: delivery.score } : {}),
    total,
  }
}

const TIPS: Record<RubricKey, (score: number) => string> = {
  clarity: (score) =>
    score >= 70
      ? 'Tus frases se entienden bien; mantén ese ritmo.'
      : 'Acorta las frases y quita muletillas: mejor una idea por frase.',
  star: (score) =>
    score >= 70
      ? 'Tu respuesta tiene contexto, acción y resultado.'
      : 'Cuenta la situación, lo que hiciste tú y el resultado (métrícalo si puedes).',
  vocabulary: (score) =>
    score >= 70
      ? 'Usas vocabulario técnico natural.'
      : 'Nombra las tecnologías y conceptos concretos: API, deploy, rollback…',
  length: (score) =>
    score >= 70
      ? 'La duración encaja con una respuesta de entrevista.'
      : 'Apunta a 35-110 palabras: ni una línea suelta ni un monólogo.',
}

/** The two weakest dimensions, with a concrete tip for each. */
export function getRubricTips(scores: RubricScores): RubricTip[] {
  const entries: { key: RubricKey; score: number }[] = [
    { key: 'clarity', score: scores.clarity },
    { key: 'star', score: scores.star },
    { key: 'vocabulary', score: scores.vocabulary },
    { key: 'length', score: scores.length },
  ]
  return entries
    .sort((a, b) => a.score - b.score)
    .slice(0, 2)
    .map((entry) => ({
      key: entry.key,
      label: DIMENSION_LABELS[entry.key],
      score: entry.score,
      tip: TIPS[entry.key](entry.score),
    }))
}

const DIMENSION_SESSIONS: Record<RubricKey | 'delivery', string[]> = {
  star: ['entrevista-tecnica-comportamental', 'entrevistas-tecnicas', 'drills-situaciones-reales'],
  clarity: ['presentaciones-de-alto-nivel', 'micro-repaso-comunicacion-b1-b2'],
  vocabulary: ['system-design-bajo-presion', 'system-design-conversacion', 'entrevistas-tecnicas'],
  length: ['system-design-bajo-presion', 'estimaciones-y-plazos'],
  delivery: ['pronunciacion-funcional-devs', 'entrevistas-tecnicas'],
}

const DIMENSION_REASONS: Record<RubricKey | 'delivery', string> = {
  star: 'Practica respuestas con contexto, acción y resultado.',
  clarity: 'Trabaja frases cortas y claras, en voz alta.',
  vocabulary: 'Refuerza vocabulario técnico en contexto.',
  length: 'Ajusta la duración: ni una línea ni un monólogo.',
  delivery: 'Mejora ritmo y muletillas hablando en voz alta.',
}

/** Concrete sessions to study next, chosen from the weakest rubric areas. */
export function getInterviewRecommendations(
  dimensions: Record<RubricKey, number>,
  delivery: number | null,
  sessions: InterviewSessionRef[],
  limit = 3,
): InterviewRecommendation[] {
  const bySlug = new Map(sessions.map((session) => [session.slug, session]))
  const ranked: { key: RubricKey | 'delivery'; score: number }[] = (
    Object.entries(dimensions) as [RubricKey, number][]
  ).map(([key, score]) => ({ key, score }))
  if (delivery !== null) ranked.push({ key: 'delivery', score: delivery })
  ranked.sort((a, b) => a.score - b.score)

  const result: InterviewRecommendation[] = []
  const seen = new Set<string>()
  for (const dimension of ranked) {
    if (dimension.score >= 70) continue
    for (const slug of DIMENSION_SESSIONS[dimension.key]) {
      if (seen.has(slug)) continue
      const session = bySlug.get(slug)
      if (!session) continue
      seen.add(slug)
      result.push({ slug, title: session.title, reason: DIMENSION_REASONS[dimension.key] })
      break
    }
    if (result.length >= limit) break
  }

  if (result.length === 0 && sessions.length > 0) {
    const fallback =
      sessions.find((session) => session.slug === 'entrevistas-tecnicas') ?? sessions[0]
    result.push({
      slug: fallback.slug,
      title: fallback.title,
      reason: 'Sigue practicando la ruta de entrevistas.',
    })
  }
  return result
}

export function buildInterviewReport(
  prompts: InterviewPrompt[],
  answers: InterviewAnswer[],
  sessions: InterviewSessionRef[] = [],
): InterviewReport {
  const byId = new Map(prompts.map((prompt) => [prompt.id, prompt]))
  const perQuestion = answers
    .filter((answer) => byId.has(answer.promptId) && !answer.skipped && answer.answer.trim())
    .map((answer) => ({
      prompt: byId.get(answer.promptId) as InterviewPrompt,
      answer: answer.answer.trim(),
      scores: scoreInterviewAnswer(answer.answer, answer.delivery),
      star: getStarBreakdown(answer.answer),
      seconds: answer.seconds,
      delivery: answer.delivery,
    }))

  const answered = perQuestion.length
  const dimensions: Record<RubricKey, number> =
    answered === 0
      ? { clarity: 0, star: 0, vocabulary: 0, length: 0 }
      : {
          clarity: Math.round(
            perQuestion.reduce((sum, item) => sum + item.scores.clarity, 0) / answered,
          ),
          star: Math.round(perQuestion.reduce((sum, item) => sum + item.scores.star, 0) / answered),
          vocabulary: Math.round(
            perQuestion.reduce((sum, item) => sum + item.scores.vocabulary, 0) / answered,
          ),
          length: Math.round(
            perQuestion.reduce((sum, item) => sum + item.scores.length, 0) / answered,
          ),
        }
  const score =
    answered === 0
      ? 0
      : Math.round(perQuestion.reduce((sum, item) => sum + item.scores.total, 0) / answered)
  const averageSeconds =
    answered === 0
      ? 0
      : Math.round(perQuestion.reduce((sum, item) => sum + item.seconds, 0) / answered)

  const deliveries = perQuestion
    .map((item) => item.delivery)
    .filter((value): value is DeliveryMetrics => Boolean(value))
  const delivery =
    deliveries.length === 0
      ? null
      : {
          score: Math.round(
            deliveries.reduce((sum, item) => sum + item.score, 0) / deliveries.length,
          ),
          wpm: Math.round(deliveries.reduce((sum, item) => sum + item.wpm, 0) / deliveries.length),
          fillerRate: Math.round(
            deliveries.reduce((sum, item) => sum + item.fillerRate, 0) / deliveries.length,
          ),
          samples: deliveries.length,
        }

  return {
    score,
    answered,
    total: prompts.length,
    averageSeconds,
    dimensions,
    delivery,
    tips: getRubricTips({ ...dimensions, total: score }),
    recommendations: getInterviewRecommendations(dimensions, delivery?.score ?? null, sessions),
    perQuestion,
  }
}
