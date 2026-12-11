import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ALL_SESSIONS } from '../data/curriculum'
import { inferExerciseSkills } from './errorPatterns'
import { isSessionRelevantToGoal } from './goals'
import {
  getInterviewReadiness,
  getRecommendedNextSession,
  getRetentionStats,
  getSkillProfile,
  getUnifiedReviewQueue,
} from './learning'
import { createDefaultState, phraseId, progressStore } from './progress'
import type { Exercise } from './types'

const firstExercise = ALL_SESSIONS[0].session.exercises[0]
const secondExercise = ALL_SESSIONS[0].session.exercises[1] ?? firstExercise

describe('learning engine', () => {
  beforeEach(() => progressStore.reset())

  it('builds a skill profile from attempts and recent errors', () => {
    const state = createDefaultState()
    state.attempts[firstExercise.id] = 5
    state.errorEvents = [
      {
        id: 'e1',
        exerciseId: firstExercise.id,
        exerciseType: firstExercise.type,
        prompt: firstExercise.prompt,
        userAnswer: 'I works',
        correctAnswer: 'I work',
        skills: ['tenses'],
        at: Date.now(),
      },
    ]

    const profile = getSkillProfile(state)
    expect(profile.length).toBeGreaterThan(0)
    expect(profile[0].seen).toBe(5)
    expect(profile[0].accuracy).toBeLessThan(100)
    expect(profile[0].weakness).toBeGreaterThan(0)
  })

  it('lets old weaknesses fade once the learner stops making those errors', () => {
    const now = Date.now()
    const day = 86_400_000
    const weaknessWithErrorsAt = (errorAt: number) => {
      const state = createDefaultState()
      state.attempts[firstExercise.id] = 3
      state.errorEvents = [0, 1, 2].map((i) => ({
        id: `stale-${i}`,
        exerciseId: firstExercise.id,
        exerciseType: firstExercise.type,
        prompt: firstExercise.prompt,
        userAnswer: 'wrong',
        correctAnswer: 'right',
        skills: inferExerciseSkills(firstExercise),
        at: errorAt - i * 1000,
      }))
      return getSkillProfile(state, now)[0].weakness
    }

    expect(weaknessWithErrorsAt(now - 90 * day)).toBeLessThan(weaknessWithErrorsAt(now))
  })

  it('unifies retention, SRS exercises and phrases in one queue', () => {
    const state = createDefaultState()
    const now = Date.now()
    state.completedExercises[firstExercise.id] = now - 1000
    state.exerciseSrs[firstExercise.id] = {
      box: 0,
      due: now - 1000,
      last: now - 1000,
      correctStreak: 1,
    }
    state.retentionChecks[`${secondExercise.id}:1`] = {
      exerciseId: secondExercise.id,
      dueAt: now - 1000,
      offsetDays: 1,
      attempts: 0,
      correct: 0,
    }
    state.phrasebook[phraseId('ship the fix')] = {
      id: phraseId('ship the fix'),
      en: 'ship the fix',
      es: 'desplegar el arreglo',
      source: 'Práctica',
      addedAt: now - 10_000,
      updatedAt: now - 10_000,
      seen: 1,
      correct: 1,
      saved: true,
      box: 0,
      due: now - 1000,
      last: now - 10_000,
      correctStreak: 1,
    } as (typeof state.phrasebook)[string]

    const kinds = new Set(getUnifiedReviewQueue(state, now).map((task) => task.kind))
    expect(kinds.has('retention')).toBe(true)
    expect(kinds.has('exercise')).toBe(true)
    expect(kinds.has('phrase')).toBe(true)
  })

  it('recommends review first when there is enough review debt', () => {
    const state = createDefaultState()
    const now = Date.now()
    for (const { session } of ALL_SESSIONS.slice(0, 6)) {
      const exercise = session.exercises[0]
      state.attempts[exercise.id] = 2
      state.completedExercises[exercise.id] = now - 1000
      state.exerciseSrs[exercise.id] = {
        box: 0,
        due: now - 1000,
        last: now - 1000,
        correctStreak: 1,
      }
    }

    const rec = getRecommendedNextSession(state, now)
    expect(rec.reviewFirst).toBe(true)
    expect(rec.dueCount).toBeGreaterThanOrEqual(5)
    expect(rec.reason).toContain('repasos')
  })

  it('schedules 24 h retention checks after a correct answer', () => {
    const exercise: Exercise = { ...firstExercise, id: 'retention-test-e1' }
    progressStore.recordExercise(exercise, true)
    const checks = Object.values(progressStore.getState().retentionChecks)
    expect(checks.length).toBe(1)
    expect(checks[0].offsetDays).toBe(1)
    expect(checks[0].dueAt).toBeGreaterThan(Date.now())
  })

  it('promotes retention up the ladder after each pass', () => {
    vi.useFakeTimers()
    try {
      const day = 86_400_000
      const start = Date.now()
      vi.setSystemTime(start)
      const exercise: Exercise = { ...firstExercise, id: 'retention-ladder-e1' }
      progressStore.recordExercise(exercise, true)
      expect(Object.values(progressStore.getState().retentionChecks)[0].offsetDays).toBe(1)

      // Pass the 24 h check: the next rung is 72 h, due three days later.
      vi.setSystemTime(start + day + 1000)
      progressStore.recordExercise(exercise, true)
      expect(
        Object.values(progressStore.getState().retentionChecks).map((check) => check.offsetDays),
      ).toContain(3)

      // Pass the 72 h check: the next rung is 7 days.
      vi.setSystemTime(start + 4 * day + 2000)
      progressStore.recordExercise(exercise, true)
      expect(
        Object.values(progressStore.getState().retentionChecks).map((check) => check.offsetDays),
      ).toContain(7)
    } finally {
      vi.useRealTimers()
    }
  })

  it('reports retention rates by offset', () => {
    const state = createDefaultState()
    state.retentionChecks = {
      'a:1': { exerciseId: 'a', dueAt: 0, offsetDays: 1, attempts: 1, correct: 1, done: true },
      'b:3': { exerciseId: 'b', dueAt: 0, offsetDays: 3, attempts: 1, correct: 0, done: true },
    }
    const stats = getRetentionStats(state)
    expect(stats.rate).toBe(50)
    expect(stats.byOffset[1].rate).toBe(100)
    expect(stats.byOffset[3].rate).toBe(0)
  })

  it('ranks a weak exercise above an older due phrase', () => {
    const state = createDefaultState()
    const now = Date.now()
    state.attempts[firstExercise.id] = 3
    state.errorEvents = [0, 1, 2].map((i) => ({
      id: `weak-${i}`,
      exerciseId: firstExercise.id,
      exerciseType: firstExercise.type,
      prompt: firstExercise.prompt,
      userAnswer: 'wrong',
      correctAnswer: 'right',
      skills: inferExerciseSkills(firstExercise),
      at: now - i * 1000,
    }))
    state.exerciseSrs[firstExercise.id] = {
      box: 0,
      due: now - 1000,
      last: now - 1000,
      correctStreak: 0,
    }
    state.phrasebook[phraseId('older phrase')] = {
      id: phraseId('older phrase'),
      en: 'older phrase',
      es: 'frase antigua',
      source: 'Práctica',
      addedAt: now - 20_000,
      updatedAt: now - 20_000,
      seen: 1,
      correct: 1,
      saved: true,
      box: 0,
      due: now - 10 * 3_600_000,
      last: now - 20_000,
      correctStreak: 1,
    } as (typeof state.phrasebook)[string]

    const queue = getUnifiedReviewQueue(state, now)
    expect(queue[0].kind).toBe('exercise')
  })

  it('interleaves kinds so a long due list never repeats one family three times', () => {
    const state = createDefaultState()
    const now = Date.now()
    for (let i = 0; i < 4; i++) {
      const id = phraseId(`phrase ${i}`)
      state.phrasebook[id] = {
        id,
        en: `phrase ${i}`,
        es: `frase ${i}`,
        source: 'Práctica',
        addedAt: now - 30_000,
        updatedAt: now - 30_000,
        seen: 1,
        correct: 1,
        saved: true,
        box: 0,
        due: now - 10 * 3_600_000,
        last: now - 30_000,
        correctStreak: 1,
      } as (typeof state.phrasebook)[string]
    }
    for (const exercise of ALL_SESSIONS[0].session.exercises.slice(0, 2)) {
      state.exerciseSrs[exercise.id] = {
        box: 0,
        due: now - 1000,
        last: now - 1000,
        correctStreak: 0,
      }
    }

    const kinds = getUnifiedReviewQueue(state, now).map((task) => task.kind)
    expect(kinds).toHaveLength(6)
    for (let i = 2; i < kinds.length; i++) {
      const threeInARow = kinds[i] === kinds[i - 1] && kinds[i] === kinds[i - 2]
      expect(threeInARow).toBe(false)
    }
  })

  it('keeps the recommendation inside the level the learner is browsing', () => {
    const state = createDefaultState()
    const rec = getRecommendedNextSession(state, Date.now(), 'B1-B2')
    const entry = ALL_SESSIONS.find((item) => item.session.id === rec.sessionId)
    expect(entry?.module.level).toBe('B1-B2')
  })

  it('falls back to the rest of the path when the preferred level is complete', () => {
    const state = createDefaultState()
    const now = Date.now()
    for (const entry of ALL_SESSIONS.filter((item) => item.module.level === 'B1-B2')) {
      state.completedSessions[entry.session.id] = now
    }
    const rec = getRecommendedNextSession(state, now, 'B1-B2')
    const entry = ALL_SESSIONS.find((item) => item.session.id === rec.sessionId)
    expect(entry?.module.level).not.toBe('B1-B2')
  })

  it('steers the next session toward the weakest skill instead of the first pending one', () => {
    const state = createDefaultState()
    const firstSession = ALL_SESSIONS[0].session
    const firstSkills = new Set(
      firstSession.exercises.flatMap((exercise) => inferExerciseSkills(exercise)),
    )
    const target = ALL_SESSIONS.slice(1)
      .map(({ session }) => ({
        session,
        skills: new Set(session.exercises.flatMap((exercise) => inferExerciseSkills(exercise))),
      }))
      .find((entry) => [...entry.skills].some((skill) => !firstSkills.has(skill)))
    expect(target).toBeDefined()
    const weakSkill = [...(target?.skills ?? [])].find((skill) => !firstSkills.has(skill))
    const weakExercise = target?.session.exercises.find((exercise) =>
      weakSkill ? inferExerciseSkills(exercise).includes(weakSkill) : false,
    )
    if (!weakExercise || !weakSkill) throw new Error('test setup: no weak exercise found')
    state.attempts[weakExercise.id] = 5
    state.errorEvents = [0, 1, 2].map((i) => ({
      id: `steer-${i}`,
      exerciseId: weakExercise.id,
      exerciseType: weakExercise.type,
      prompt: weakExercise.prompt,
      userAnswer: 'wrong',
      correctAnswer: 'right',
      skills: inferExerciseSkills(weakExercise),
      at: Date.now() - i * 1000,
    }))

    const rec = getRecommendedNextSession(state)
    expect(rec.sessionId).not.toBe(firstSession.id)
    expect(rec.reason).toContain('Refuerza')
  })

  it('measures interview readiness from coverage, accuracy and retention', () => {
    const fresh = createDefaultState()
    const start = getInterviewReadiness(fresh)
    expect(start.sessionsTotal).toBeGreaterThan(0)
    expect(start.sessionsDone).toBe(0)
    expect(start.band).toBe('empezando')

    const trained = createDefaultState()
    const now = Date.now()
    for (const entry of ALL_SESSIONS.filter(({ session }) =>
      isSessionRelevantToGoal(session.slug, 'interviews'),
    )) {
      trained.completedSessions[entry.session.id] = now
    }
    const ready = getInterviewReadiness(trained, now)
    expect(ready.sessionsDone).toBe(ready.sessionsTotal)
    expect(ready.score).toBeGreaterThan(start.score)
    expect(ready.band).toBe('listo')
  })

  it('reviews the card closest to being forgotten first', () => {
    const state = createDefaultState()
    const now = Date.now()
    const [fragile, stable] = ALL_SESSIONS[0].session.exercises
    const due = now - 1000
    const tenDays = 10 * 86_400_000
    state.exerciseSrs[fragile.id] = {
      box: 2,
      due,
      last: now - tenDays,
      correctStreak: 2,
      stability: 2,
    }
    state.exerciseSrs[stable.id] = {
      box: 2,
      due,
      last: now - tenDays,
      correctStreak: 2,
      stability: 200,
    }
    const ids = getUnifiedReviewQueue(state, now).map((task) => task.exerciseId)
    expect(ids.indexOf(fragile.id)).toBeLessThan(ids.indexOf(stable.id))
  })

  it('recommends consolidating a finished path when skills are still weak', () => {
    const state = createDefaultState()
    const now = Date.now()
    for (const entry of ALL_SESSIONS) state.completedSessions[entry.session.id] = now
    const exercise = ALL_SESSIONS[0].session.exercises[0]
    state.attempts[exercise.id] = 4
    state.errorEvents = [0, 1, 2, 3].map((i) => ({
      id: `consolidate-${i}`,
      exerciseId: exercise.id,
      exerciseType: exercise.type,
      prompt: exercise.prompt,
      userAnswer: 'wrong',
      correctAnswer: 'right',
      skills: inferExerciseSkills(exercise),
      at: now - i * 1000,
    }))

    const rec = getRecommendedNextSession(state, now)
    expect(rec.reason).toContain('Consolida')
  })
})
