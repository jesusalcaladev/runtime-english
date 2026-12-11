import { expect, type Locator, type Page, test } from '@playwright/test'
import { getSessionBySlug } from '../src/data/curriculum'
import type { Exercise } from '../src/lib/types'

const SESSION_SLUG = 'verbos-reyes'
const entry = getSessionBySlug(SESSION_SLUG)
if (!entry) throw new Error(`missing session ${SESSION_SLUG}`)
const session = entry.session

const norm = (value: string) => value.replace(/\s+/g, ' ').trim()

async function clickEnabledByText(row: Locator, text: string) {
  const enabled = row.locator('button:enabled')
  const texts = (await enabled.allTextContents()).map((value) => value.trim())
  const index = texts.indexOf(text)
  if (index === -1) throw new Error(`word not available: ${text} (${texts.join(' | ')})`)
  await enabled.nth(index).click()
}

/** Answer the currently displayed exercise correctly, using the real content. */
async function answerExercise(page: Page, exercise: Exercise) {
  const scope = page.locator('#practica')
  if (exercise.type === 'choice') {
    await scope.getByText(exercise.options[exercise.answer], { exact: true }).first().click()
  } else if (exercise.type === 'multi-choice') {
    for (const index of exercise.answers) {
      await scope.getByText(exercise.options[index], { exact: true }).first().click()
    }
  } else if (exercise.type === 'builder') {
    const sourceRow = scope.locator('div.mt-5.space-y-4 > div').nth(1)
    for (const word of exercise.words) await clickEnabledByText(sourceRow, word)
  } else if (exercise.type === 'fill-blank') {
    const inputs = scope.locator('input[type="text"], input:not([type])')
    for (let index = 0; index < exercise.blanks.length; index += 1) {
      await inputs.nth(index).fill(exercise.blanks[index])
    }
  } else if (exercise.type === 'match') {
    for (const pair of exercise.pairs) {
      await scope.getByText(pair.en, { exact: true }).first().click()
      await scope.getByText(pair.es, { exact: true }).first().click()
    }
  } else if ('answer' in exercise) {
    // write / listen / speak / shadow / roleplay / fix-error all accept typed text.
    await scope.locator('textarea').first().fill(exercise.answer)
  } else {
    throw new Error(`unsupported exercise type for the walkthrough: ${exercise.type}`)
  }
}

const combos = [
  { name: 'móvil 390 · oscuro', width: 390, height: 844, theme: 'dark' },
  { name: 'móvil 390 · claro', width: 390, height: 844, theme: 'light' },
  { name: 'tablet 768 · oscuro', width: 768, height: 1024, theme: 'dark' },
  { name: 'tablet 768 · claro', width: 768, height: 1024, theme: 'light' },
]

for (const combo of combos) {
  test(`completa una sesión real y persiste el aprendizaje · ${combo.name}`, async ({ page }) => {
    // CI runners are slower and this drives a whole session in a browser.
    test.setTimeout(240_000)
    const pageErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    await page.setViewportSize({ width: combo.width, height: combo.height })
    await page.addInitScript((theme) => {
      localStorage.setItem(
        'runtimeenglish_v3',
        JSON.stringify({ settings: { onboarded: true, name: 'Dev', theme } }),
      )
      localStorage.setItem('runtimeenglish_changelog_seen_v1', '999.0.0')
      // Keep an explicit light choice from being migrated to the dark default.
      localStorage.setItem('runtimeenglish_dark_default_v2', '1')
    }, combo.theme)

    await page.goto(`/session/${SESSION_SLUG}.html`, { waitUntil: 'networkidle' })

    for (let step = 0; step < session.exercises.length; step += 1) {
      const prompt = norm((await page.locator('#practica h3').first().textContent()) ?? '')
      const exercise = session.exercises.find((item) => norm(item.prompt) === prompt)
      expect(exercise, `unknown prompt: ${prompt}`).toBeTruthy()
      await answerExercise(page, exercise as Exercise)
      await page
        .locator('#practica')
        .getByRole('button', { name: /Comprobar|Check/ })
        .click()
      const next = page
        .locator('#practica')
        .getByRole('button', { name: /Siguiente|Next|Ver resultado|Continuar/ })
      await expect(next.first()).toBeVisible()
      await next.first().click()
    }

    await expect(page.getByText(/Sesión completada|Session completed/).first()).toBeVisible()

    // The class closes with the recap and the explain-back, on every size/theme.
    await expect(page.getByText('Resumen de la clase')).toBeVisible()
    await expect(page.getByText('Explícalo con tus palabras')).toBeVisible()

    // Explain-back is recorded as speaking practice (hydrates on scroll).
    const explain = page.getByRole('textbox', { name: 'Tu explicación' })
    await expect(explain).toBeVisible({ timeout: 20_000 })
    await explain.scrollIntoViewIfNeeded()
    await explain.fill(
      'I learned the present simple: the server needs a restart and I think the issue is in the cache.',
    )
    await page.getByRole('button', { name: 'Revisar mis ideas' }).click()
    await expect(page.getByText(/Cubriste \d+ de \d+/)).toBeVisible({ timeout: 15_000 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
      'horizontal overflow',
    ).toBe(false)
    expect(pageErrors).toEqual([])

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
    expect(stored.xp).toBeGreaterThan(0)
    expect(stored.speaking?.map((event: { kind: string }) => event.kind)).toContain('explain')
  })
}
