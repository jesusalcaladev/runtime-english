import { ALL_SESSIONS } from '../data/curriculum'
import { getRecommendedNextSession, getSkillProfile, getUnifiedReviewQueue } from './learning'
import type { ProgressState } from './progress'
import { getSessionMinutes } from './sessionTime'
import { getConsistencyStats } from './studyPlan'
import type { Level } from './types'

export type TodayStepKind = 'review' | 'weak' | 'lesson' | 'speaking'

export interface TodayStep {
  id: string
  kind: TodayStepKind
  title: string
  detail: string
  href: string
  minutes: number
  count?: number
}

export interface TodayPlan {
  steps: TodayStep[]
  minutes: number
  done: { exercises: number; target: number }
}

export interface TodayPlanOptions {
  level?: Level
  now?: number
}

const MAX_STEPS = 3
const DEFAULT_MINUTES = 15
const DAY_MS = 86_400_000
/** Without any oral practice for this long, the plan suggests some. */
const SPEAKING_STALE_DAYS = 3

function sessionMinutes(sessionId: string): number {
  const entry = ALL_SESSIONS.find((item) => item.session.id === sessionId)
  return entry ? getSessionMinutes(entry.session) : 10
}

/**
 * One deterministic plan for today, built from the same signals the rest of the
 * app uses: due reviews (retention + FSRS + phrases), the weakest skill and the
 * next lesson. Steps are ordered by learning value and capped by the daily
 * budget so the plan is always doable in one sitting.
 */
export function getTodayPlan(state: ProgressState, options: TodayPlanOptions = {}): TodayPlan {
  const now = options.now ?? Date.now()
  const queue = getUnifiedReviewQueue(state, now, 50)
  const dueExercises = queue.filter((task) => task.kind !== 'phrase').length
  const duePhrases = queue.filter((task) => task.kind === 'phrase').length
  const weak = getSkillProfile(state, now)[0]
  const recommendation = getRecommendedNextSession(state, now, options.level)
  const plan = state.settings.plan
  const budget = Math.min(60, Math.max(5, plan?.dailyMinutes ?? DEFAULT_MINUTES))
  const consistency = getConsistencyStats(state)

  // Speaking memory: the plan nudges oral practice when it has been idle.
  const lastSpeaking = (state.speaking ?? []).reduce((last, event) => Math.max(last, event.at), 0)
  const speakingDue = lastSpeaking === 0 || now - lastSpeaking >= SPEAKING_STALE_DAYS * DAY_MS
  const interviewGoal = state.settings.goal === 'interviews'
  const speakingStep: TodayStep = interviewGoal
    ? {
        id: 'speaking-interview',
        kind: 'speaking',
        title: 'Simulacro de entrevista',
        detail: '5 preguntas con rúbrica',
        href: '/interview',
        minutes: 6,
      }
    : {
        id: 'speaking-standup',
        kind: 'speaking',
        title: 'Standup en voz alta',
        detail: 'Ayer · hoy · bloqueos',
        href: '/standup',
        minutes: 3,
      }

  const steps: TodayStep[] = []

  if (queue.length > 0) {
    const parts = [
      dueExercises > 0 ? `${dueExercises} ejercicio${dueExercises === 1 ? '' : 's'}` : '',
      duePhrases > 0 ? `${duePhrases} frase${duePhrases === 1 ? '' : 's'}` : '',
    ].filter(Boolean)
    steps.push({
      id: 'review',
      kind: 'review',
      title: 'Repasar lo que vence',
      detail: parts.join(' + '),
      href: dueExercises === 0 ? '/practice?mode=phrases' : '/practice?mode=review',
      minutes: Math.min(12, Math.max(3, Math.ceil(queue.length * 0.75))),
      count: queue.length,
    })
  }

  // With interview preparation as the goal, the speaking drill goes first.
  if (speakingDue && interviewGoal) steps.push(speakingStep)

  if (weak && weak.weakness >= 0.35 && !(speakingDue && interviewGoal)) {
    steps.push({
      id: `weak-${weak.skill}`,
      kind: 'weak',
      title: `Reforzar ${weak.label}`,
      detail: `${weak.accuracy}% de precisión · ${weak.errors} fallo${weak.errors === 1 ? '' : 's'}`,
      href: '/practice?mode=weak',
      minutes: 5,
    })
  }

  const lessonMinutes = sessionMinutes(recommendation.sessionId)
  steps.push({
    id: 'lesson',
    kind: 'lesson',
    title: recommendation.title,
    detail:
      state.settings.goal && state.settings.goal !== 'all'
        ? `Sesión · ${lessonMinutes} min`
        : `Siguiente en la ruta · ${lessonMinutes} min`,
    href: `/session/${recommendation.slug}`,
    minutes: lessonMinutes,
  })

  // Otherwise the oral drill is the last optional step (when the budget fits).
  if (speakingDue && !interviewGoal) steps.push(speakingStep)

  // The first step always fits; later steps only when the budget allows them.
  const capped: TodayStep[] = []
  let minutes = 0
  for (const step of steps) {
    if (capped.length > 0 && minutes + step.minutes > budget) continue
    capped.push(step)
    minutes += step.minutes
    if (capped.length >= MAX_STEPS) break
  }

  return {
    steps: capped,
    minutes,
    done: {
      exercises: consistency.todayExercises,
      target: plan?.dailyExercises ?? 8,
    },
  }
}
