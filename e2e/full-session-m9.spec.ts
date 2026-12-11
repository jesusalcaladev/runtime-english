import { expect, type Locator, type Page, test } from '@playwright/test'
import { getSessionBySlug } from '../src/data/curriculum'
import type { DialogueBranchExercise, Exercise } from '../src/lib/types'

const SESSION_SLUG = 'system-design-bajo-presion'
const entry = getSessionBySlug(SESSION_SLUG)
if (!entry) throw new Error(`missing session ${SESSION_SLUG}`)
const session = entry.session

const norm = (value: string) => value.replace(/\s+/g, ' ').trim()
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

async function clickEnabledByText(row: Locator, text: string) {
  const enabled = row.locator('button:enabled')
  const texts = (await enabled.allTextContents()).map((value) => value.trim())
  const index = texts.indexOf(text)
  if (index === -1) throw new Error(`word not available: ${text} (${texts.join(' | ')})`)
  await enabled.nth(index).click()
}

const speakAnswer = session.exercises.find((exercise) => exercise.type === 'speak')
if (!speakAnswer || !('answer' in speakAnswer)) throw new Error('m9-l3 needs a speak exercise')

/**
 * Completes the m9 system-design interview session: choice, builder, a
 * branching dialogue with follow-ups, speak (fake recognizer), roleplay and
 * write. Then checks the recap, explain-back and persisted learning state.
 */
test('completa una sesión m9 con roleplay, diálogo ramificado y speaking', async ({ page }) => {
  test.setTimeout(240_000)

  await page.addInitScript((spokenAnswer) => {
    // Headless stand-in for the browser recognizer: speaks the expected line.
    class FakeRecognition {
      lang = ''
      interimResults = false
      maxAlternatives = 1
      continuous = false
      onresult: ((event: unknown) => void) | null = null
      onerror: ((event: unknown) => void) | null = null
      onend: (() => void) | null = null
      start() {
        const emit = (transcript: string, isFinal: boolean) => {
          const result = { 0: { transcript, confidence: 0.95 }, isFinal, length: 1 }
          this.onresult?.({ resultIndex: 0, results: { 0: result, length: 1 } })
        }
        setTimeout(() => emit(spokenAnswer.slice(0, 20), false), 300)
        setTimeout(() => emit(spokenAnswer, true), 1200)
        setTimeout(() => this.onend?.(), 1600)
      }
      stop() {
        this.onend?.()
      }
    }
    Object.defineProperty(window, 'SpeechRecognition', {
      value: FakeRecognition,
      configurable: true,
    })
    Object.defineProperty(window, 'webkitSpeechRecognition', {
      value: FakeRecognition,
      configurable: true,
    })
    // Headless Chrome has no microphone: grant a fake stream for the permission check.
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) },
      configurable: true,
    })
    localStorage.setItem(
      'runtimeenglish_v3',
      JSON.stringify({ settings: { onboarded: true, name: 'Dev', theme: 'dark' } }),
    )
    localStorage.setItem('runtimeenglish_changelog_seen_v1', '999.0.0')
    localStorage.setItem('runtimeenglish_dark_default_v2', '1')
  }, speakAnswer.answer)

  await page.goto(`/session/${SESSION_SLUG}.html`, { waitUntil: 'domcontentloaded' })
  await expect(page.locator('#practica h3').first()).toBeVisible({ timeout: 60_000 })

  for (let step = 0; step < session.exercises.length; step += 1) {
    const scope = page.locator('#practica')
    const prompt = norm((await scope.locator('h3').first().textContent()) ?? '')
    const exercise = session.exercises.find((item) => norm(item.prompt) === prompt)
    expect(exercise, `unknown prompt: ${prompt}`).toBeTruthy()
    const current = exercise as Exercise

    if (current.type === 'choice') {
      await scope.getByText(current.options[current.answer], { exact: true }).first().click()
    } else if (current.type === 'builder') {
      const sourceRow = scope.locator('div.mt-5.space-y-4 > div').nth(1)
      for (const word of current.words) await clickEnabledByText(sourceRow, word)
    } else if (current.type === 'dialogue-branch') {
      const branch = current as DialogueBranchExercise
      for (const branchStep of branch.steps) {
        const correct = branchStep.choices.find((choice) => choice.correct)
        if (!correct) throw new Error('dialogue step without a correct choice')
        await scope.getByRole('button', { name: new RegExp(escapeRegExp(correct.en)) }).click()
        await scope.getByRole('button', { name: /Siguiente|Next/ }).click()
      }
    } else if (current.type === 'speak') {
      await scope.getByRole('button', { name: /Practicar pronunciación con micrófono/ }).click()
      await expect(scope.getByText(/Detectado:/)).toContainText(/.{5,}/, { timeout: 20_000 })
    } else if ('answer' in current) {
      await scope.locator('textarea').first().fill(current.answer)
    } else {
      throw new Error(`unsupported exercise type: ${current.type}`)
    }

    await scope.getByRole('button', { name: /Comprobar|Check/ }).click()
    const next = scope.getByRole('button', { name: /Siguiente|Next|Ver resultado|Continuar/ })
    await expect(next.first()).toBeVisible({ timeout: 20_000 })
    await next.first().click()
  }

  await expect(page.getByText(/Sesión completada|Session completed/).first()).toBeVisible()
  await expect(page.getByText('Resumen de la clase')).toBeVisible()
  await expect(page.getByText('Explícalo con tus palabras')).toBeVisible()

  const explain = page.getByRole('textbox', { name: 'Tu explicación' })
  await expect(explain).toBeVisible({ timeout: 20_000 })
  await explain.scrollIntoViewIfNeeded()
  await explain.fill(
    'I learned to clarify requirements, describe the architecture and explain the trade-off between latency and reliability.',
  )
  await page.getByRole('button', { name: 'Revisar mis ideas' }).click()
  await expect(page.getByText(/Cubriste \d+ de \d+/)).toBeVisible({ timeout: 15_000 })

  const stored = await page.evaluate(() => {
    const raw = localStorage.getItem('runtimeenglish_v3')
    return raw ? JSON.parse(raw) : {}
  })
  const count = (value: unknown) =>
    value && typeof value === 'object' ? Object.keys(value as Record<string, unknown>).length : 0
  expect(count(stored.completedExercises)).toBe(session.exercises.length)
  expect(count(stored.exerciseSrs)).toBe(session.exercises.length)
  expect(count(stored.retentionChecks)).toBe(session.exercises.length)
  expect(count(stored.completedSessions)).toBe(1)
  expect(stored.speaking?.map((event: { kind: string }) => event.kind)).toContain('explain')
})
