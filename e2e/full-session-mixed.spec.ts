import { expect, type Locator, test } from '@playwright/test'
import { getSessionBySlug } from '../src/data/curriculum'
import type { DialogueBranchExercise, Exercise } from '../src/lib/types'

/**
 * Third full-session proof with a different exercise mix than
 * verbos-reyes (choice/listen/fill-blank/builder/write) and m9-l3
 * (dialogue-branch/speak/roleplay): here we cover dialogue-order, match,
 * shadow and another dialogue-branch.
 */
const SESSION_SLUG = 'slack-trabajo-asincrono'
const entry = getSessionBySlug(SESSION_SLUG)
if (!entry) throw new Error(`missing session ${SESSION_SLUG}`)
const session = entry.session

const norm = (value: string) => value.replace(/\s+/g, ' ').trim()
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

async function clickEnabledByText(row: Locator, text: string) {
  const enabled = row.locator('button:enabled')
  const texts = (await enabled.allTextContents()).map((value) => value.trim())
  const index = texts.indexOf(text)
  if (index === -1) throw new Error(`option not available: ${text} (${texts.join(' | ')})`)
  await enabled.nth(index).click()
}

test('completa una sesión con dialogue-order, match y shadow', async ({ page }) => {
  test.setTimeout(240_000)

  await page.addInitScript(() => {
    localStorage.setItem(
      'runtimeenglish_v3',
      JSON.stringify({ settings: { onboarded: true, name: 'Dev', theme: 'dark' } }),
    )
    localStorage.setItem('runtimeenglish_changelog_seen_v1', '999.0.0')
    localStorage.setItem('runtimeenglish_dark_default_v2', '1')
  })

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
    } else if (current.type === 'dialogue-order') {
      for (const line of current.lines) {
        await scope.getByText(line, { exact: true }).first().click()
      }
    } else if (current.type === 'match') {
      for (const pair of current.pairs) {
        await scope.getByText(pair.en, { exact: true }).first().click()
        await scope.getByText(pair.es, { exact: true }).first().click()
      }
    } else if (current.type === 'dialogue-branch') {
      const branch = current as DialogueBranchExercise
      for (const branchStep of branch.steps) {
        const correct = branchStep.choices.find((choice) => choice.correct)
        if (!correct) throw new Error('dialogue step without a correct choice')
        await scope.getByRole('button', { name: new RegExp(escapeRegExp(correct.en)) }).click()
        await scope.getByRole('button', { name: /Siguiente|Next/ }).click()
      }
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
})
