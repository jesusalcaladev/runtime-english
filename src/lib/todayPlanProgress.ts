import { todayKey } from './progress'

const STORAGE_KEY = 'runtimeenglish_today_plan_v1'

interface StoredPlan {
  date: string
  done: string[]
}

function read(now: number): StoredPlan {
  const date = todayKey(new Date(now))
  if (typeof window === 'undefined') return { date, done: [] }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { date, done: [] }
    const value = JSON.parse(raw) as Partial<StoredPlan>
    if (value.date !== date || !Array.isArray(value.done)) return { date, done: [] }
    return {
      date,
      done: value.done.filter((id): id is string => typeof id === 'string'),
    }
  } catch {
    return { date, done: [] }
  }
}

/** Steps of today's plan the learner checked, scoped to the current day. */
export function getTodayPlanDone(now = Date.now()): string[] {
  return read(now).done
}

/** Toggle one step; yesterday's checks are discarded automatically. */
export function toggleTodayPlanStep(id: string, now = Date.now()): string[] {
  const current = read(now)
  const done = current.done.includes(id)
    ? current.done.filter((value) => value !== id)
    : [...current.done, id]
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: current.date, done }))
    } catch {}
  }
  return done
}
