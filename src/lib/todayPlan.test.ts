import { describe, expect, it } from 'vitest'
import { ALL_SESSIONS } from '../data/curriculum'
import { getRecommendedNextSession } from './learning'
import { createDefaultState, type ProgressState } from './progress'
import { getTodayPlan } from './todayPlan'

const now = Date.now()
const firstExercise = ALL_SESSIONS[0].session.exercises[0]

function withDueExercise(state: ProgressState): ProgressState {
  state.completedExercises[firstExercise.id] = now - 1000
  state.exerciseSrs[firstExercise.id] = {
    box: 0,
    due: now - 1000,
    last: now - 1000,
    correctStreak: 1,
  }
  return state
}

describe('today plan', () => {
  it('puts due review first', () => {
    const plan = getTodayPlan(withDueExercise(createDefaultState()), { now })
    expect(plan.steps[0]).toMatchObject({ kind: 'review' })
    expect(plan.steps[0].count).toBeGreaterThan(0)
  })

  it('always offers the next lesson', () => {
    const plan = getTodayPlan(createDefaultState(), { now })
    const lesson = plan.steps.find((step) => step.kind === 'lesson')
    expect(lesson).toBeDefined()
    expect(lesson?.href.startsWith('/session/')).toBe(true)
  })

  it('caps the steps with the daily budget', () => {
    const state = withDueExercise(createDefaultState())
    state.settings = {
      ...state.settings,
      plan: {
        dailyMinutes: 5,
        dailyExercises: 4,
        weeklySessions: 3,
        weeklyExercises: 12,
        monthlySessions: 10,
        monthlyExercises: 40,
        focus: 'all',
        level: 'A1',
      },
    }
    const plan = getTodayPlan(state, { now })
    expect(plan.steps).toHaveLength(1)
    expect(plan.steps[0].kind).toBe('review')
    expect(plan.minutes).toBeLessThanOrEqual(5)
  })

  it('follows the level being browsed for the lesson step', () => {
    const state = createDefaultState()
    const expected = getRecommendedNextSession(state, now, 'B1-B2')
    const plan = getTodayPlan(state, { now, level: 'B1-B2' })
    const lesson = plan.steps.find((step) => step.kind === 'lesson')
    expect(lesson?.href).toBe(`/session/${expected.slug}`)
  })

  it('puts the interview drill first when speaking is stale and interviews are the goal', () => {
    const state = createDefaultState()
    state.settings = {
      ...state.settings,
      goal: 'interviews',
      plan: {
        dailyMinutes: 30,
        dailyExercises: 8,
        weeklySessions: 4,
        weeklyExercises: 30,
        monthlySessions: 16,
        monthlyExercises: 110,
        focus: 'interviews',
        level: 'A1',
      },
    }
    const plan = getTodayPlan(state, { now })
    const speakingIndex = plan.steps.findIndex((step) => step.kind === 'speaking')
    const lessonIndex = plan.steps.findIndex((step) => step.kind === 'lesson')
    expect(speakingIndex).toBeGreaterThanOrEqual(0)
    expect(speakingIndex).toBeLessThan(lessonIndex)
    expect(plan.steps[speakingIndex].href).toBe('/interview')
  })

  it('suggests the standup when speaking is stale on a normal goal', () => {
    const state = createDefaultState()
    state.settings = {
      ...state.settings,
      plan: {
        dailyMinutes: 30,
        dailyExercises: 8,
        weeklySessions: 4,
        weeklyExercises: 30,
        monthlySessions: 16,
        monthlyExercises: 110,
        focus: 'all',
        level: 'A1',
      },
    }
    const plan = getTodayPlan(state, { now })
    expect(plan.steps.some((step) => step.href === '/standup')).toBe(true)
  })

  it('drops the speaking step after recent oral practice', () => {
    const state = createDefaultState()
    state.speaking = [{ kind: 'standup', score: 60, at: now - 1000 }]
    state.settings = {
      ...state.settings,
      plan: {
        dailyMinutes: 30,
        dailyExercises: 8,
        weeklySessions: 4,
        weeklyExercises: 30,
        monthlySessions: 16,
        monthlyExercises: 110,
        focus: 'all',
        level: 'A1',
      },
    }
    const plan = getTodayPlan(state, { now })
    expect(plan.steps.some((step) => step.kind === 'speaking')).toBe(false)
  })
})
