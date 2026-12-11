import { ALL_SESSIONS } from '../data/curriculum'
import { MICRO_POST_CHECKS } from '../data/posts'
import { PRACTICE_PACK_EXERCISES } from '../data/practices'
import { type ErrorSkill, inferExerciseSkills, SKILL_LABELS } from './errorPatterns'
import { GOAL_LABELS, isSessionRelevantToGoal } from './goals'
import { getMasteredSessionIds } from './mastery'
import {
  getDuePhraseEntries,
  isExerciseDue,
  type ProgressState,
  RETENTION_LADDER,
  type RetentionOffset,
} from './progress'
import type { Level } from './types'

export type ReviewTaskKind = 'retention' | 'exercise' | 'phrase'

export interface ReviewTask {
  id: string
  kind: ReviewTaskKind
  dueAt: number
  label: string
  prompt: string
  answer?: string
  skill?: ErrorSkill
  exerciseId?: string
  phraseId?: string
  sessionTitle?: string
}

export interface SkillProfileItem {
  skill: ErrorSkill
  label: string
  seen: number
  errors: number
  accuracy: number
  weakness: number
  recentErrors: number
}

const DAY_MS = 86_400_000

/** Perfil de habilidades derivado del historial real de intentos y errores. */
export function getSkillProfile(state: ProgressState, now = Date.now()): SkillProfileItem[] {
  const totals = new Map<
    ErrorSkill,
    { seen: number; errors: number; recentErrors: number; lastErrorAt: number }
  >()
  const exerciseSkills = new Map<string, ErrorSkill[]>()
  // Ejercicios de currículo + prácticas extra + micro-posts (todo integrado).
  const knownExercises = [
    ...ALL_SESSIONS.flatMap(({ session }) => session.exercises),
    ...PRACTICE_PACK_EXERCISES,
    ...MICRO_POST_CHECKS,
  ]
  const findSkills = (exerciseId: string): ErrorSkill[] => {
    let skills = exerciseSkills.get(exerciseId)
    if (!skills) {
      const entry = knownExercises.find((exercise) => exercise.id === exerciseId)
      skills = entry ? inferExerciseSkills(entry) : []
      exerciseSkills.set(exerciseId, skills)
    }
    return skills
  }

  // One pass over the error history instead of filtering it per exercise.
  const errorsByExercise = new Map<
    string,
    { errors: number; recentErrors: number; lastErrorAt: number }
  >()
  for (const event of state.errorEvents ?? []) {
    const entry = errorsByExercise.get(event.exerciseId) ?? {
      errors: 0,
      recentErrors: 0,
      lastErrorAt: 0,
    }
    entry.errors += 1
    if (now - event.at <= 7 * DAY_MS) entry.recentErrors += 1
    entry.lastErrorAt = Math.max(entry.lastErrorAt, event.at)
    errorsByExercise.set(event.exerciseId, entry)
  }

  for (const [exerciseId, attempts] of Object.entries(state.attempts ?? {})) {
    if (attempts <= 0) continue
    const history = errorsByExercise.get(exerciseId) ?? {
      errors: 0,
      recentErrors: 0,
      lastErrorAt: 0,
    }
    for (const skill of findSkills(exerciseId)) {
      const current = totals.get(skill) ?? {
        seen: 0,
        errors: 0,
        recentErrors: 0,
        lastErrorAt: 0,
      }
      current.seen += attempts
      current.errors += history.errors
      current.recentErrors += history.recentErrors
      current.lastErrorAt = Math.max(current.lastErrorAt, history.lastErrorAt)
      totals.set(skill, current)
    }
  }

  return Array.from(totals.entries())
    .map(([skill, value]) => {
      const accuracy = value.seen === 0 ? 0 : Math.max(0, (value.seen - value.errors) / value.seen)
      const recency = Math.min(1, value.recentErrors / 3)
      // A skill that has been clean for weeks should stop steering the plan:
      // decay only after a grace period so a normal one-week gap is untouched.
      const daysSinceError = value.lastErrorAt
        ? Math.max(0, (now - value.lastErrorAt) / DAY_MS)
        : Number.POSITIVE_INFINITY
      const freshness = Number.isFinite(daysSinceError)
        ? Math.max(0.35, Math.exp(-Math.max(0, daysSinceError - 14) / 30))
        : 0.35
      const weakness = Math.min(1, ((1 - accuracy) * 0.7 + recency * 0.3) * freshness)
      return {
        skill,
        label: SKILL_LABELS[skill],
        seen: value.seen,
        errors: value.errors,
        accuracy: Math.round(accuracy * 100),
        weakness,
        recentErrors: value.recentErrors,
      }
    })
    .sort((a, b) => b.weakness - a.weakness || b.seen - a.seen)
}

/** Una sola cola de repaso: retención diferida, ejercicios SRS y frases. */
export function getUnifiedReviewQueue(
  state: ProgressState,
  now = Date.now(),
  limit = 20,
): ReviewTask[] {
  const tasks: ReviewTask[] = []
  const exerciseById = new Map(
    ALL_SESSIONS.flatMap(({ session }) =>
      session.exercises.map((exercise) => [exercise.id, { exercise, session }] as const),
    ),
  )

  for (const [key, check] of Object.entries(state.retentionChecks ?? {})) {
    if (check.done || check.dueAt > now) continue
    const found = exerciseById.get(check.exerciseId)
    if (!found) continue
    tasks.push({
      id: `retention-${key}`,
      kind: 'retention',
      dueAt: check.dueAt,
      label: RETENTION_LABELS[check.offsetDays] ?? `Retención ${check.offsetDays} días`,
      prompt: found.exercise.prompt,
      answer: 'answer' in found.exercise ? String(found.exercise.answer) : undefined,
      skill: inferExerciseSkills(found.exercise)[0],
      exerciseId: check.exerciseId,
      sessionTitle: found.session.title,
    })
  }

  const retentionDueIds = new Set(
    Object.values(state.retentionChecks ?? {})
      .filter((check) => !check.done && check.dueAt <= now)
      .map((check) => check.exerciseId),
  )

  for (const { session, exercise } of ALL_SESSIONS.flatMap(({ session }) =>
    session.exercises.map((exercise) => ({ session, exercise })),
  )) {
    if (retentionDueIds.has(exercise.id)) continue
    if (!isExerciseDue(state, exercise.id, now)) continue
    const srs = state.exerciseSrs?.[exercise.id]
    tasks.push({
      id: `exercise-${exercise.id}`,
      kind: 'exercise',
      dueAt: srs?.due ?? now,
      label: session.title,
      prompt: exercise.prompt,
      answer: 'answer' in exercise ? String(exercise.answer) : undefined,
      skill: inferExerciseSkills(exercise)[0],
      exerciseId: exercise.id,
      sessionTitle: session.title,
    })
  }

  for (const entry of getDuePhraseEntries(state, now)) {
    tasks.push({
      id: `phrase-${entry.id}`,
      kind: 'phrase',
      dueAt: entry.due ?? now,
      label: 'Frase · diccionario',
      prompt: entry.en,
      answer: entry.es,
      phraseId: entry.id,
    })
  }

  return interleaveByKind(rankReviewTasks(tasks, state, now)).slice(0, limit)
}

/** Weight per task family: a fragile 24 h recall check beats routine phrase review. */
const REVIEW_KIND_WEIGHT: Record<ReviewTaskKind, number> = {
  retention: 2.2,
  exercise: 1.4,
  phrase: 1,
}

/**
 * Orders review work by learning value instead of raw due date: overdue time,
 * weak skills and fragile retention checks first. A phrase that has been due
 * for a week is not more urgent than an exercise the learner keeps failing.
 */
function rankReviewTasks(tasks: ReviewTask[], state: ProgressState, now: number): ReviewTask[] {
  const weakness = new Map(
    getSkillProfile(state, now).map((item) => [item.skill, item.weakness] as const),
  )
  const DAY_MS = 86_400_000
  const score = (task: ReviewTask): number => {
    const overdueHours = Math.max(0, now - task.dueAt) / 3_600_000
    // Logarithmic and capped: being a week late matters, but repeated failure
    // on a skill should still outrank a very old, easy phrase.
    const urgency = Math.min(2, Math.log1p(overdueHours) * 0.6)
    const weakBoost = task.skill ? (weakness.get(task.skill) ?? 0) * 2 : 0
    // FSRS stability tells us how close this card really is to being forgotten:
    // a stable card that is a week late is safer than a fragile one.
    const srs = task.exerciseId ? state.exerciseSrs?.[task.exerciseId] : undefined
    const stability = srs?.stability
    const elapsedDays = srs ? Math.max(0, (now - (srs.last ?? now)) / DAY_MS) : 0
    const retrievability = stability && stability > 0 ? Math.exp(-elapsedDays / stability) : 1
    const riskBoost = (1 - retrievability) * 1.5
    return REVIEW_KIND_WEIGHT[task.kind] + urgency + weakBoost + riskBoost
  }
  return [...tasks].sort((a, b) => score(b) - score(a) || a.dueAt - b.dueAt)
}

/**
 * Spreads task families across the round (interleaving) while keeping the
 * highest-value task first and the priority order inside each family. At each
 * step the family with the most remaining items goes next, unless that would
 * make three in a row and another family is still waiting.
 */
function interleaveByKind(sorted: ReviewTask[]): ReviewTask[] {
  if (sorted.length <= 2) return sorted
  const [first, ...rest] = sorted
  const rank = new Map(rest.map((task, index) => [task.id, index] as const))
  const buckets = new Map<ReviewTaskKind, ReviewTask[]>()
  for (const task of rest) {
    const bucket = buckets.get(task.kind)
    if (bucket) bucket.push(task)
    else buckets.set(task.kind, [task])
  }

  const result: ReviewTask[] = [first]
  while (result.length < sorted.length) {
    const entries = [...buckets.entries()].filter(([, list]) => list.length > 0)
    if (!entries.length) break
    entries.sort(
      (a, b) =>
        b[1].length - a[1].length || (rank.get(a[1][0].id) ?? 0) - (rank.get(b[1][0].id) ?? 0),
    )
    const lastKind = result[result.length - 1]?.kind
    const secondLastKind = result[result.length - 2]?.kind
    const blockedKind = lastKind === secondLastKind ? lastKind : null
    const pick = entries.find(([kind]) => kind !== blockedKind) ?? entries[0]
    const next = pick[1].shift()
    if (next) result.push(next)
  }
  return result
}

export interface NextRecommendation {
  sessionId: string
  slug: string
  title: string
  reason: string
  reviewFirst: boolean
  dueCount: number
  weakSkill?: SkillProfileItem
}

/**
 * Siguiente paso con criterio de dominio: primero repasar si hay deuda,
 * después reforzar la habilidad más débil y, si no, avanzar en el orden canónico.
 */
export function getRecommendedNextSession(
  state: ProgressState,
  now = Date.now(),
  preferredLevel?: Level,
): NextRecommendation {
  const dueCount = getUnifiedReviewQueue(state, now, 50).length
  const flat = ALL_SESSIONS
  const inPreferredLevel = (entry: (typeof flat)[number]) =>
    !preferredLevel || entry.module.level === preferredLevel
  const firstIncomplete =
    flat.find((entry) => inPreferredLevel(entry) && !state.completedSessions[entry.session.id]) ??
    flat.find(({ session }) => !state.completedSessions[session.id]) ??
    flat[flat.length - 1]
  const profile = getSkillProfile(state, now)
  const weak = profile[0]
  const weakness = new Map(profile.map((item) => [item.skill, item.weakness] as const))
  const goal = state.settings.goal ?? 'all'

  // Score every unfinished session: how much weak-skill practice it offers,
  // whether it matches the learner's goal, and how early it sits in the path.
  const unfinished = flat.filter(({ session }) => !state.completedSessions[session.id])
  const preferredPool = unfinished.filter(inPreferredLevel)
  const unfinishedPool = preferredPool.length > 0 ? preferredPool : unfinished
  // Sessions already completed but not mastered still deserve a revisit when
  // they train the weakest skill: mastery matters more than reaching the next
  // lesson. They carry a penalty so a fresh session with similar value wins.
  const mastered = new Set(getMasteredSessionIds(state))
  const consolidationPool =
    weak && weak.weakness >= 0.4
      ? flat.filter(
          (entry) =>
            inPreferredLevel(entry) &&
            Boolean(state.completedSessions[entry.session.id]) &&
            !mastered.has(entry.session.id) &&
            entry.session.exercises.some((exercise) =>
              inferExerciseSkills(exercise).includes(weak.skill),
            ),
        )
      : []
  const candidates = [...unfinishedPool, ...consolidationPool]
  const ranked = candidates
    .map((entry, order) => {
      const skills = entry.session.exercises.flatMap((exercise) => inferExerciseSkills(exercise))
      const weakTraining = skills.reduce((sum, skill) => sum + (weakness.get(skill) ?? 0), 0)
      const goalBoost = isSessionRelevantToGoal(entry.session.slug, goal) ? 0.8 : 0
      const pathPenalty = Math.min(0.5, order * 0.002)
      const consolidationPenalty = state.completedSessions[entry.session.id] ? 0.7 : 0
      return {
        entry,
        skills,
        score: weakTraining * 1.2 + goalBoost - pathPenalty - consolidationPenalty,
      }
    })
    .sort((a, b) => b.score - a.score)
  const best = ranked[0]?.entry ?? firstIncomplete
  const bestTrainsWeak =
    weak !== undefined && (ranked[0]?.skills ?? []).includes(weak.skill) && weak.weakness >= 0.4

  if (dueCount >= 5) {
    return {
      sessionId: firstIncomplete.session.id,
      slug: firstIncomplete.session.slug,
      title: firstIncomplete.session.title,
      reason: `Tienes ${dueCount} repasos pendientes. Repasar antes de avanzar mejora la retención.`,
      reviewFirst: true,
      dueCount,
      weakSkill: weak,
    }
  }

  if (bestTrainsWeak && weak) {
    const consolidating = Boolean(state.completedSessions[best.session.id])
    return {
      sessionId: best.session.id,
      slug: best.session.slug,
      title: best.session.title,
      reason: consolidating
        ? `Consolida ${best.session.title}: aún no la dominas.`
        : `Refuerza ${weak.label}: esta sesión lo practica antes de seguir la ruta.`,
      reviewFirst: false,
      dueCount,
      weakSkill: weak,
    }
  }

  if (goal !== 'all' && isSessionRelevantToGoal(best.session.slug, goal)) {
    return {
      sessionId: best.session.id,
      slug: best.session.slug,
      title: best.session.title,
      reason: `Encaja con tu objetivo · ${GOAL_LABELS[goal]}.`,
      reviewFirst: false,
      dueCount,
      weakSkill: weak,
    }
  }

  return {
    sessionId: best.session.id,
    slug: best.session.slug,
    title: best.session.title,
    reason:
      dueCount > 0
        ? `Siguiente sesión del recorrido · ${dueCount} repasos cortos te esperan.`
        : 'Siguiente sesión del recorrido: tus habilidades bases están en buen estado.',
    reviewFirst: false,
    dueCount,
    weakSkill: weak,
  }
}

const RETENTION_LABELS: Record<RetentionOffset, string> = {
  1: 'Retención 24 h',
  3: 'Retención 72 h',
  7: 'Retención 7 días',
  21: 'Retención 21 días',
}

export interface RetentionStats {
  scheduled: number
  due: number
  passed: number
  failed: number
  rate: number
  byOffset: Record<RetentionOffset, { passed: number; failed: number; rate: number }>
} /** Métrica real de retención diferida (24 h y 72 h). */
export function getRetentionStats(state: ProgressState, now = Date.now()): RetentionStats {
  const checks = Object.values(state.retentionChecks ?? {})
  const byOffset = Object.fromEntries(
    RETENTION_LADDER.map((offset) => [offset, { passed: 0, failed: 0, rate: 0 }]),
  ) as RetentionStats['byOffset']
  let passed = 0
  let failed = 0
  for (const check of checks) {
    const correct = check.correct > 0
    if (check.attempts > 0) {
      if (correct) passed++
      else failed++
      byOffset[check.offsetDays][correct ? 'passed' : 'failed']++
    }
  }
  for (const offset of RETENTION_LADDER) {
    const total = byOffset[offset].passed + byOffset[offset].failed
    byOffset[offset].rate = total === 0 ? 0 : Math.round((byOffset[offset].passed / total) * 100)
  }
  const total = passed + failed
  return {
    scheduled: checks.length,
    due: checks.filter((check) => !check.done && check.dueAt <= now).length,
    passed,
    failed,
    rate: total === 0 ? 0 : Math.round((passed / total) * 100),
    byOffset,
  }
}

export interface InterviewReadiness {
  score: number
  band: 'empezando' | 'calentando' | 'listo'
  sessionsDone: number
  sessionsTotal: number
  retentionRate: number
  accuracy: number
  weakest?: SkillProfileItem
}

/**
 * "Am I ready for an interview?" blends three honest signals: how much of the
 * interview-relevant path is done, how accurate the learner is on real attempts
 * and how well material is retained after delays.
 */
export function getInterviewReadiness(state: ProgressState, now = Date.now()): InterviewReadiness {
  const interviewSessions = ALL_SESSIONS.filter(({ session }) =>
    isSessionRelevantToGoal(session.slug, 'interviews'),
  )
  const sessionsDone = interviewSessions.filter(
    ({ session }) => state.completedSessions[session.id],
  ).length
  const sessionsTotal = interviewSessions.length
  const coverage = sessionsTotal === 0 ? 0 : sessionsDone / sessionsTotal

  const profile = getSkillProfile(state, now)
  const accuracy =
    profile.length === 0
      ? 0
      : Math.round(profile.reduce((sum, item) => sum + item.accuracy, 0) / profile.length)
  const averageWeakness =
    profile.length === 0
      ? 0
      : profile.reduce((sum, item) => sum + item.weakness, 0) / profile.length
  const retentionRate = getRetentionStats(state, now).rate

  const score = Math.round(
    Math.min(1, coverage * 0.5 + (1 - averageWeakness) * 0.3 + (retentionRate / 100) * 0.2) * 100,
  )

  return {
    score,
    band: score >= 70 ? 'listo' : score >= 40 ? 'calentando' : 'empezando',
    sessionsDone,
    sessionsTotal,
    retentionRate,
    accuracy,
    weakest: profile[0],
  }
}
