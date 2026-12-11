import { describe, expect, it } from 'vitest'
import {
  buildInterviewReport,
  getRubricTips,
  type InterviewPrompt,
  pickInterviewPrompts,
  scoreInterviewAnswer,
} from './interviewSim'

const STRONG =
  'Last month the checkout API was failing under load. I profiled the database queries, added a cache and rewrote the hot endpoint. As a result, latency dropped from 800 ms to 120 ms and the error rate fell 40%.'

const PROMPTS: InterviewPrompt[] = Array.from({ length: 6 }, (_, index) => ({
  id: `q${index}`,
  prompt: `Question ${index}`,
  type: 'write',
  sessionTitle: 'Entrevistas técnicas',
  sessionSlug: 'entrevistas-tecnicas',
}))

describe('interview simulation', () => {
  it('scores a structured technical answer higher than a vague one', () => {
    const good = scoreInterviewAnswer(STRONG)
    const vague = scoreInterviewAnswer(
      'Well, um, I think it was like, you know, fine. I did stuff.',
    )

    expect(good.star).toBeGreaterThan(vague.star)
    expect(good.vocabulary).toBeGreaterThan(vague.vocabulary)
    expect(good.total).toBeGreaterThan(vague.total)
    expect(good.total).toBeGreaterThan(60)
  })

  it('rewards a healthy answer length', () => {
    expect(scoreInterviewAnswer(STRONG).length).toBe(100)
    expect(scoreInterviewAnswer('Too short.').length).toBeLessThan(30)
  })

  it('returns zeros for an empty answer', () => {
    expect(scoreInterviewAnswer('   ')).toEqual({
      clarity: 0,
      star: 0,
      vocabulary: 0,
      length: 0,
      total: 0,
    })
  })

  it('picks unique prompts deterministically with a seeded random', () => {
    const first = pickInterviewPrompts(PROMPTS, 3, () => 0.5)
    const second = pickInterviewPrompts(PROMPTS, 3, () => 0.5)
    expect(first.map((prompt) => prompt.id)).toEqual(second.map((prompt) => prompt.id))
    expect(new Set(first.map((prompt) => prompt.id)).size).toBe(3)
  })

  it('builds a report from the answered questions', () => {
    const report = buildInterviewReport(PROMPTS.slice(0, 2), [
      { promptId: 'q0', answer: STRONG, seconds: 40, skipped: false },
      { promptId: 'q1', answer: '', seconds: 10, skipped: true },
    ])

    expect(report.answered).toBe(1)
    expect(report.total).toBe(2)
    expect(report.averageSeconds).toBe(40)
    expect(report.score).toBeGreaterThan(0)
    expect(report.tips).toHaveLength(2)
    expect(report.perQuestion[0]?.prompt.id).toBe('q0')
  })

  it('tips target the weakest dimensions first', () => {
    const tips = getRubricTips({ clarity: 20, star: 90, vocabulary: 80, length: 100, total: 70 })
    expect(tips[0]?.key).toBe('clarity')
    expect(tips).toHaveLength(2)
  })
})
