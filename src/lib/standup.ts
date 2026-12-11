export type StandupSectionId = 'yesterday' | 'today' | 'blockers'

export interface StandupSection {
  id: StandupSectionId
  label: string
  covered: boolean
  hint: string
}

export interface StandupFeedback {
  sections: StandupSection[]
  score: number
  structure: number
  words: number
  tips: string[]
  missing: string[]
  model: string
}

const SECTIONS: Record<StandupSectionId, { label: string; cue: RegExp; hint: string }> = {
  yesterday: {
    label: 'Ayer',
    cue: /\b(yesterday|since then|last (week|month|time)|i (finished|shipped|merged|fixed|reviewed|worked on|completed|closed|deployed|tested|paired|debugged|wrote|built|migrated|released|pushed|opened)|we (shipped|merged|released|closed))\b/i,
    hint: 'Qué terminaste ayer, en pasado.',
  },
  today: {
    label: 'Hoy',
    cue: /\b(today|next|i (will|am going to|plan to|intend to|will keep)|i'm (going to|working on)|plan(ned)? to|continue with|pick up)\b/i,
    hint: 'Qué harás hoy, en futuro.',
  },
  blockers: {
    label: 'Bloqueos',
    cue: /\b(block(er|ed|ing)?s?|stuck|waiting (for|on)|need(s)? (help|access|review|approval)|no blockers|nothing blocking|can't|cannot|dependency|blocked by)\b/i,
    hint: 'Qué te bloquea… o “no blockers”.',
  },
}

const PAST_VERB =
  /\b(shipped|merged|fixed|reviewed|finished|completed|closed|deployed|tested|paired|debugged|wrote|built|migrated|released|worked on|pushed|opened)\b/i
const FUTURE_CUE = /\b(will|going to|plan to|intend to|next|today i|pick up|continue)\b/i

const FILLERS = ['um', 'uh', 'like', 'you know', 'basically', 'actually', 'kind of', 'sort of']

/**
 * Local standup coach: completeness (yesterday / today / blockers), tense
 * hints and length. It gives feedback, not a grade.
 */
export function analyzeStandup(raw: string): StandupFeedback {
  const text = raw.trim()
  const words = text.split(/\s+/).filter((word) => /[a-z0-9]/i.test(word)).length

  const sections = (Object.keys(SECTIONS) as StandupSectionId[]).map((id) => {
    const rule = SECTIONS[id]
    return { id, label: rule.label, covered: rule.cue.test(text), hint: rule.hint }
  })
  const covered = sections.filter((section) => section.covered).length
  const structure = Math.round((covered / sections.length) * 100)

  const length =
    words === 0
      ? 0
      : words < 20
        ? Math.round((words / 20) * 100)
        : words <= 100
          ? 100
          : Math.max(40, Math.round(100 - (words - 100) / 2))

  const fillerCount = FILLERS.reduce((sum, filler) => {
    const matches = text.toLowerCase().match(new RegExp(`\\b${filler}\\b`, 'g'))
    return sum + (matches?.length ?? 0)
  }, 0)
  const clarity = words === 0 ? 0 : Math.max(0, 100 - fillerCount * 8)

  const score = words === 0 ? 0 : Math.round(structure * 0.5 + length * 0.2 + clarity * 0.3)

  const tips: string[] = []
  if (words === 0) {
    tips.push('Escribe o dicta tu standup para analizarlo.')
  } else {
    if (!sections[0].covered) tips.push('Empieza por ayer: “Yesterday I shipped…”')
    if (!sections[1].covered) tips.push('Di qué harás hoy: “Today I will…”')
    if (!sections[2].covered) tips.push('Cierra con bloqueos: “No blockers” o “I’m blocked by…”')
    if (sections[0].covered && !PAST_VERB.test(text)) {
      tips.push('Para ayer usa pasado: shipped, fixed, reviewed…')
    }
    if (sections[1].covered && !FUTURE_CUE.test(text)) {
      tips.push('Para hoy usa futuro: I will / I’m going to…')
    }
    if (words < 20) tips.push('Un standup de 25-90 palabras se sigue bien.')
    if (words > 100) tips.push('Acórtalo: 1-2 frases por bloque.')
  }

  return {
    sections,
    score,
    structure,
    words,
    tips: tips.slice(0, 3),
    missing: sections.filter((section) => !section.covered).map((section) => section.label),
    model: 'Yesterday I shipped the login fix. Today I will review the open PRs. No blockers.',
  }
}
