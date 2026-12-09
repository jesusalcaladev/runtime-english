import { describe, expect, it } from 'vitest'
import {
  buildExercisePool,
  buildPhrasePool,
  diversify,
  getPracticeStats,
  type PracticeItem,
  pickUnique,
  reviewScore,
} from './practice'
import { createDefaultState, type ExerciseSrs, type PhrasebookEntry } from './progress'
import type { Exercise } from './types'

function item(id: string, sessionSlug = 'daily-standup'): PracticeItem {
  const exercise: Exercise = {
    id,
    type: 'choice',
    prompt: `Prompt ${id}`,
    options: ['a', 'b'],
    answer: 0,
    explanation: '',
  }
  return {
    exercise,
    sessionId: 's1',
    sessionSlug,
    sessionTitle: 'Session',
    moduleCode: 'M1',
    cefr: 'A1',
  }
}

describe('practice', () => {
  it('pickUnique removes duplicate exercise ids and respects limit', () => {
    const items = [item('e1'), item('e1'), item('e2'), item('e3')]
    const picked = pickUnique(items, 2)
    expect(picked.map((i) => i.exercise.id)).toEqual(['e1', 'e2'])
  })

  it('reviewScore prioritizes attempted-but-not-done items', () => {
    const state = createDefaultState()
    const now = Date.now()
    const a = item('a')
    const b = item('b')
    state.attempts.a = 2 // attempted, not completed
    state.completedExercises.b = now
    state.attempts.b = 1
    const srsEntry: ExerciseSrs = { box: 1, due: now + 100000, last: now, correctStreak: 1 }
    state.exerciseSrs.b = srsEntry

    expect(reviewScore(a, state, now)).toBeGreaterThan(reviewScore(b, state, now))
  })

  it('getPracticeStats counts due, weak and unseen', () => {
    const state = createDefaultState()
    const now = Date.now()
    const items = [item('due'), item('weak'), item('new')]
    state.attempts.weak = 2 // no completion => weak
    state.attempts.due = 1
    state.completedExercises.due = now - 1000
    state.exerciseSrs.due = { box: 1, due: now - 1, last: now - 1000, correctStreak: 1 }

    const stats = getPracticeStats(items, state, now)
    expect(stats.weak).toBeGreaterThanOrEqual(1)
    expect(stats.unseen).toBe(1)
    expect(stats.dueReview).toBeGreaterThanOrEqual(1)
    expect(stats.total).toBe(3)
  })

  it('buildExercisePool returns unique items up to count', () => {
    const state = createDefaultState()
    const now = Date.now()
    const items = [item('e1'), item('e2'), item('e3'), item('e3')]
    const pool = buildExercisePool(items, state, 'mix', 3, now, () => 0.1)
    expect(pool.length).toBeLessThanOrEqual(3)
    expect(new Set(pool.map((p) => p.exercise.id)).size).toBe(pool.length)
  })

  it('diversify breaks runs of the same key without dropping priority', () => {
    expect(diversify(['a', 'a', 'a', 'b'], (value) => value)).toEqual(['a', 'a', 'b', 'a'])
    // A far-away key is not pulled in just to break a run.
    const spread = diversify(['a', 'a', 'a', ...Array(10).fill('c'), 'b'], (value) => value)
    expect(spread.slice(0, 4)).toEqual(['a', 'a', 'c', 'a'])
  })

  it('review mode keeps goal-relevant due items first', () => {
    const state = createDefaultState()
    state.settings = { ...state.settings, goal: 'interviews' }
    const now = Date.now()
    const relevant = item('rel', 'entrevistas-tecnicas')
    const other = item('oth', 'slang')
    for (const id of ['rel', 'oth']) {
      state.attempts[id] = 1
      state.completedExercises[id] = now - 1000
      state.exerciseSrs[id] = { box: 1, due: now - 1000, last: now - 2000, correctStreak: 1 }
    }
    const pool = buildExercisePool([other, relevant], state, 'review', 2, now, () => 0.5)
    expect(pool[0].exercise.id).toBe('rel')
  })

  it('mix keeps the highest-value exercise first instead of shuffling it away', () => {
    const state = createDefaultState()
    const now = Date.now()
    const fresh = item('fresh')
    const struggling = item('struggling')
    state.attempts.struggling = 3 // attempted but never completed = top priority
    const pool = buildExercisePool([fresh, struggling], state, 'mix', 1, now, () => 0.99)
    expect(pool[0].exercise.id).toBe('struggling')
  })

  it('buildPhrasePool merges due and weak phrase entries', () => {
    const state = createDefaultState()
    const now = Date.now()
    const entryA: PhrasebookEntry = {
      id: 'a',
      en: 'A',
      es: 'A',
      source: 'x',
      addedAt: now,
      updatedAt: now,
      seen: 1,
      correct: 0,
      saved: false,
      box: 0,
      due: now - 10,
      last: now - 10,
      correctStreak: 0,
    }
    const entryB: PhrasebookEntry = {
      id: 'b',
      en: 'B',
      es: 'B',
      source: 'x',
      addedAt: now,
      updatedAt: now,
      seen: 1,
      correct: 0,
      saved: false,
      box: 0,
      due: now + 100000,
      last: now,
      correctStreak: 0,
    }
    state.phrasebook = { a: entryA, b: entryB }
    const pool = buildPhrasePool(state, 10)
    expect(pool.some((p) => p.id === 'a')).toBe(true)
  })
})
