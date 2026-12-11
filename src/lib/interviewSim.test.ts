import { describe, expect, it } from 'vitest'
import {
  buildInterviewReport,
  getInterviewRecommendations,
  getRubricTips,
  getStarBreakdown,
  type InterviewPrompt,
  pickInterviewPrompts,
  scoreDelivery,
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

  it('needs real speech time and rewards a natural pace', () => {
    expect(scoreDelivery('hello world')).toBeNull()
    expect(scoreDelivery('hello world', 0)).toBeNull()

    const transcript = 'Yesterday I shipped the cache fix and today I will review the pull request'
    const words = 14
    const ideal = scoreDelivery(transcript, (words / 135) * 60_000)
    const rushed = scoreDelivery(transcript, (words / 300) * 60_000)
    const slow = scoreDelivery(transcript, (words / 50) * 60_000)
    expect(ideal?.wpm).toBe(135)
    expect(ideal!.score).toBeGreaterThan(rushed!.score)
    expect(ideal!.score).toBeGreaterThan(slow!.score)
  })

  it('penalizes filler words', () => {
    const clean = scoreDelivery('I shipped the fix', 3000)
    const fillers = scoreDelivery('um I like shipped the fix you know', 3000)
    expect(fillers!.fillerRate).toBeGreaterThan(clean!.fillerRate)
    expect(fillers!.score).toBeLessThan(clean!.score)
  })

  it('weighs delivery only for spoken answers', () => {
    const typed = scoreInterviewAnswer(STRONG)
    const rushed = scoreDelivery(STRONG, 8_000)
    const spoken = scoreInterviewAnswer(STRONG, rushed)
    expect(typed.delivery).toBeUndefined()
    expect(spoken.delivery).toBe(rushed?.score)
    expect(spoken.total).toBeLessThan(typed.total)
  })

  it('aggregates delivery in the report', () => {
    const delivery = scoreDelivery(STRONG, 22_000)
    const report = buildInterviewReport(PROMPTS.slice(0, 1), [
      {
        promptId: 'q0',
        answer: STRONG,
        seconds: 20,
        skipped: false,
        delivery: delivery ?? undefined,
      },
    ])
    expect(report.delivery).toMatchObject({ samples: 1 })
    expect(report.delivery?.wpm).toBeGreaterThan(0)
    expect(report.perQuestion[0]?.delivery).toBeDefined()
  })

  it('breaks a STAR answer into its parts', () => {
    expect(getStarBreakdown(STRONG)).toEqual({
      context: true,
      action: true,
      result: true,
      score: 100,
    })
    const contextOnly = getStarBreakdown('Last month the API was slow.')
    expect(contextOnly.context).toBe(true)
    expect(contextOnly.action).toBe(false)
    expect(contextOnly.result).toBe(false)
    expect(contextOnly.score).toBe(33)
  })

  it('recommends concrete sessions for the weakest area', () => {
    const sessions = [
      { slug: 'entrevista-tecnica-comportamental', title: 'Entrevista técnica y comportamental' },
      { slug: 'system-design-bajo-presion', title: 'System design bajo presión' },
      { slug: 'pronunciacion-funcional-devs', title: 'Pronunciación funcional' },
      { slug: 'entrevistas-tecnicas', title: 'Entrevistas técnicas' },
    ]
    const structure = getInterviewRecommendations(
      { clarity: 90, star: 20, vocabulary: 90, length: 90 },
      null,
      sessions,
    )
    expect(structure[0]?.slug).toBe('entrevista-tecnica-comportamental')
    expect(structure[0]?.reason).toContain('contexto')

    const delivery = getInterviewRecommendations(
      { clarity: 90, star: 90, vocabulary: 90, length: 90 },
      10,
      sessions,
    )
    expect(delivery[0]?.slug).toBe('pronunciacion-funcional-devs')

    const nothingWeak = getInterviewRecommendations(
      { clarity: 90, star: 90, vocabulary: 90, length: 90 },
      null,
      sessions,
    )
    expect(nothingWeak[0]?.slug).toBe('entrevistas-tecnicas')
  })

  it('includes the STAR breakdown and recommendations in the report', () => {
    const report = buildInterviewReport(
      PROMPTS.slice(0, 1),
      [{ promptId: 'q0', answer: STRONG, seconds: 20, skipped: false }],
      [{ slug: 'entrevista-tecnica-comportamental', title: 'Entrevista técnica' }],
    )
    expect(report.perQuestion[0]?.star.action).toBe(true)
    expect(report.recommendations.length).toBeGreaterThan(0)
  })
})
