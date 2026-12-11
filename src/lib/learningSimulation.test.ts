import { describe, expect, it } from 'vitest'
import type { ExerciseSrs } from './progress'
import { nextSrsFsrs } from './srsFsrs'

const DAY = 86_400_000
const START = Date.UTC(2026, 0, 1)

/**
 * FSRS power forgetting curve (R = 0.9 exactly when elapsed = stability,
 * which is how FSRS defines stability). Used only to measure the simulation.
 */
function retrievability(stability: number, elapsedDays: number): number {
  const factor = 19 / 81
  return (1 + factor * Math.max(0, elapsedDays / stability)) ** -0.5
}

/**
 * End-to-end check that the scheduler actually teaches: the only thing that
 * differs between the two arms is *when* the same number of reviews happen.
 * Recall is estimated with the FSRS stability the app itself persists
 * (R ≈ exp(-elapsed / stability)), so this exercises the real scheduler.
 */
function simulate(days: number, schedule: 'srs' | 'massed') {
  const reviewDays: number[] = []
  let card: ExerciseSrs | undefined
  let day = 0
  while (day < days) {
    reviewDays.push(day)
    card = nextSrsFsrs(card, true, START + day * DAY)
    day = Math.max(day + 1, Math.ceil((card.due - START) / DAY))
  }
  const srsReviewCount = reviewDays.length

  if (schedule === 'massed') {
    reviewDays.length = 0
    // Same number of reviews, crammed into the first days.
    for (let index = 0; index < srsReviewCount; index += 1) reviewDays.push(index * 0.25)
  }

  card = undefined
  let nextReview = 0
  let recallSum = 0
  let samples = 0
  for (let time = 0; time <= days; time += 0.25) {
    while (nextReview < reviewDays.length && reviewDays[nextReview] <= time) {
      card = nextSrsFsrs(card, true, START + reviewDays[nextReview] * DAY)
      nextReview += 1
    }
    // Ignore the tail after the last scheduled review: nothing is due there yet.
    if (nextReview >= reviewDays.length) continue
    if (time < 7 || !Number.isInteger(time) || !card?.stability) continue
    const elapsedDays = Math.max(0, (START + time * DAY - card.last) / DAY)
    recallSum += retrievability(card.stability, elapsedDays)
    samples += 1
  }

  return {
    reviews: srsReviewCount,
    averageRecall: samples ? recallSum / samples : 0,
    stability: card?.stability ?? 0,
  }
}

describe('learning simulation', () => {
  it('keeps recall high for 90 days with a handful of spaced reviews', () => {
    const srs = simulate(90, 'srs')
    const massed = simulate(90, 'massed')

    // Spaced: retention stays in the healthy band and intervals grow a lot.
    expect(srs.averageRecall).toBeGreaterThan(0.85)
    expect(srs.stability).toBeGreaterThan(30)
    expect(srs.reviews).toBeLessThan(15)

    // Cramming the same reviews early is much worse later on.
    expect(massed.averageRecall).toBeLessThan(srs.averageRecall - 0.25)
  })

  it('grows the interval instead of repeating the same one', () => {
    let card: ExerciseSrs | undefined
    const intervals: number[] = []
    for (let review = 0; review < 5; review += 1) {
      const at = review === 0 ? START : (card?.due ?? START)
      card = nextSrsFsrs(card, true, at)
      intervals.push(Math.round((card.due - at) / DAY))
    }
    for (let index = 1; index < intervals.length; index += 1) {
      expect(intervals[index]).toBeGreaterThanOrEqual(intervals[index - 1])
    }
    expect(intervals[intervals.length - 1]).toBeGreaterThan(intervals[0])
  })
})
