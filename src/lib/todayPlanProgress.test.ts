// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { getTodayPlanDone, toggleTodayPlanStep } from './todayPlanProgress'

function createStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value))
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => store.clear(),
  }
}

describe('today plan progress', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'localStorage', {
      value: createStorage(),
      configurable: true,
    })
  })

  it('toggles steps and keeps them for the same day', () => {
    const now = Date.now()
    expect(getTodayPlanDone(now)).toEqual([])
    expect(toggleTodayPlanStep('review', now)).toEqual(['review'])
    expect(toggleTodayPlanStep('lesson', now)).toEqual(['review', 'lesson'])
    expect(getTodayPlanDone(now)).toEqual(['review', 'lesson'])
    expect(toggleTodayPlanStep('review', now)).toEqual(['lesson'])
  })

  it('starts clean on a new day', () => {
    const now = Date.now()
    toggleTodayPlanStep('review', now)
    expect(getTodayPlanDone(now + 86_400_000)).toEqual([])
  })

  it('ignores corrupted storage', () => {
    window.localStorage.setItem('runtimeenglish_today_plan_v1', '{not json')
    expect(getTodayPlanDone()).toEqual([])
  })
})
