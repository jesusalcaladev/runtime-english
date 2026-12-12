import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

/**
 * The video list is a hydrated island: a click that lands before hydration is
 * silently lost. Retry until the detail view actually opens.
 */
async function openVideo(page: Page) {
  await expect(async () => {
    await page.getByRole('button', { name: /How to Speak So That People Want to Listen/ }).click()
    await expect(page.getByRole('button', { name: 'Volver a la biblioteca' })).toBeVisible({
      timeout: 1_500,
    })
  }).toPass({ timeout: 15_000 })
}

/** Click the exercise dots until the detector matches (fresh session only). */
async function goToExercise(page: Page, detect: () => Promise<boolean>): Promise<boolean> {
  const dots = page.locator('#practica fieldset button')
  const count = await dots.count()
  for (let index = 0; index < count; index += 1) {
    await dots.nth(index).click()
    // The island re-renders asynchronously: retry the detector instead of
    // assuming a fixed delay is enough under parallel load.
    for (let attempt = 0; attempt < 6; attempt += 1) {
      if (await detect()) return true
      await page.waitForTimeout(120)
    }
  }
  return false
}

/** Seed an onboarded learner so the dashboard (not the landing) renders. */
const seedOnboarded = () => {
  localStorage.setItem(
    'runtimeenglish_v3',
    JSON.stringify({ settings: { onboarded: true, name: 'Dev' } }),
  )
  // Pretend every release was already read, so the notes modal does not cover the page.
  localStorage.setItem('runtimeenglish_changelog_seen_v1', '999.0.0')
}

test.describe('dashboard stability', () => {
  test('removes the loading skeleton and keeps the greeting stable', async ({ page }) => {
    await page.addInitScript(seedOnboarded)
    await page.goto('/index.html')
    await expect(page.locator('#dashboard-skeleton')).toHaveCount(0)

    const greeting = page.getByText(/^(Hola|Hey)/).first()
    const before = await greeting.textContent()
    await page.waitForTimeout(1500)
    await expect(page.getByText(/^(Hola|Hey)/).first()).toHaveText(before ?? '')
  })

  test('the level switcher changes the roadmap in place', async ({ page }) => {
    await page.addInitScript(seedOnboarded)
    await page.goto('/index.html')
    await page.getByRole('button', { name: /B1-B2/ }).click()
    await expect(page.getByRole('heading', { name: /Sesiones · B1-B2/ })).toBeVisible()
    await expect(page).toHaveURL(/\?level=B1-B2/)
  })

  test('a first visit shows the academy landing and its enrollment', async ({ page }) => {
    await page.goto('/index.html')
    await expect(
      page.getByRole('heading', { name: 'El inglés que tu carrera ya usa.' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: /Empezar mi ruta/ })).toBeVisible()
    await expect(page.getByText('Matrícula')).toBeVisible()
  })
})

test.describe('exercise techniques', () => {
  test('builder reorders, listen hints and the role-play chat work', async ({ page }) => {
    test.setTimeout(90_000)
    await page.goto('/session/verbos-reyes.html')
    await expect(page.locator('#practica h3').first()).toBeVisible()

    expect(
      await goToExercise(
        page,
        async () => (await page.getByRole('button', { name: /Escuchar audio/ }).count()) > 0,
      ),
    ).toBe(true)
    await page.getByRole('button', { name: /Pista/ }).click()
    await expect(page.getByText(/palabras ·/)).toBeVisible()
    await page.getByRole('button', { name: /Pista 1/ }).click()
    await expect(page.getByText(/T··/)).toBeVisible()

    expect(
      await goToExercise(
        page,
        async () => (await page.locator('div.min-h-\\[64px\\]').count()) > 0,
      ),
    ).toBe(true)
    const source = page.locator('#practica div.mt-5.space-y-4 > div').nth(1)
    await source.locator('button:enabled').nth(0).click()
    await source.locator('button:enabled').nth(0).click()

    const tiles = page.locator('[data-tile-index]')
    const before = await tiles.allTextContents()
    expect(before.length).toBe(2)
    await tiles.first().focus()
    await page.keyboard.press('ArrowRight')
    const after = await page.locator('[data-tile-index]').allTextContents()
    expect(after[0]).toBe(before[1])
    expect(after[1]).toBe(before[0])

    await page.goto('/session/incidentes-rfc-demos-feedback.html')
    await expect(page.locator('#practica h3').first()).toBeVisible()
    expect(
      await goToExercise(page, async () => (await page.getByText('1 comentario').count()) > 0),
    ).toBe(true)
    const token = page.getByRole('button', { name: /^Sugerir cambio en/ }).first()
    const tokenText = (await token.textContent()) ?? ''
    await token.click()
    await page
      .getByRole('textbox', { name: 'Corrección de la palabra' })
      .fill(`${tokenText}-reviewed`)
    await page.getByRole('button', { name: 'Sugerir cambio', exact: true }).click()
    await expect(page.getByText(/-reviewed/)).toBeVisible()

    await page.goto('/session/system-design-bajo-presion.html')
    await expect(page.locator('#practica h3').first()).toBeVisible()
    expect(
      await goToExercise(
        page,
        async () => (await page.getByPlaceholder('Responde como en la entrevista…').count()) > 0,
      ),
    ).toBe(true)
    await expect(page.getByPlaceholder('Responde como en la entrevista…')).toBeVisible()
  })
})

test.describe('learning loop', () => {
  test('a correct review records attempts, SRS and a retention check', async ({ page }) => {
    await page.addInitScript(() => {
      const now = Date.now()
      localStorage.setItem(
        'runtimeenglish_v3',
        JSON.stringify({
          settings: { onboarded: true },
          attempts: { 'm1-l1-e1': 1 },
          exerciseSrs: {
            'm1-l1-e1': { box: 1, due: now - 1000, last: now - 86_400_000, correctStreak: 1 },
          },
        }),
      )
      localStorage.setItem('runtimeenglish_changelog_seen_v1', '999.0.0')
    })

    await page.goto('/practice.html?mode=review')
    await expect(page.getByText(/This library/)).toBeVisible()
    await page.getByRole('button', { name: /needs/ }).first().click()
    await page.getByRole('button', { name: /Comprobar|Check/ }).click()

    await expect
      .poll(() =>
        page.evaluate(() => {
          const raw = localStorage.getItem('runtimeenglish_v3')
          const stored = raw ? JSON.parse(raw) : {}
          return {
            attempts: stored.attempts?.['m1-l1-e1'] ?? 0,
            retention: Object.keys(stored.retentionChecks ?? {}),
            stability: stored.exerciseSrs?.['m1-l1-e1']?.stability ?? 0,
          }
        }),
      )
      .toMatchObject({
        attempts: 2,
        retention: expect.arrayContaining(['m1-l1-e1:1']),
      })
  })
})

test.describe('today plan', () => {
  test('suggests speaking practice until it is done', async ({ page }) => {
    await page.addInitScript(() => {
      // Only seed the first load: later navigations must keep what the app saved.
      if (localStorage.getItem('runtimeenglish_v3')) return
      localStorage.setItem(
        'runtimeenglish_v3',
        JSON.stringify({
          settings: {
            onboarded: true,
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
          },
        }),
      )
      localStorage.setItem('runtimeenglish_changelog_seen_v1', '999.0.0')
    })

    await page.goto('/index.html')
    await expect(page.getByRole('link', { name: /Standup en voz alta/ })).toBeVisible()

    await page.goto('/standup.html')
    await page
      .getByRole('textbox', { name: 'Tu standup' })
      .fill('Yesterday I shipped a fix. Today I will review PRs. No blockers.')
    await page.getByRole('button', { name: /Revisar standup/ }).click()

    await page.goto('/index.html')
    await expect(page.getByRole('link', { name: /Standup en voz alta/ })).toHaveCount(0)
  })
})

test.describe('standup drill', () => {
  test('checks a standup and reports the missing section', async ({ page }) => {
    await page.goto('/standup.html')
    await page
      .getByRole('textbox', { name: 'Tu standup' })
      .fill('Yesterday I shipped the login fix. Today I will review the PRs.')
    await page.getByRole('button', { name: /Revisar standup/ }).click()

    await expect(page.getByText('Resultado')).toBeVisible()
    await expect(page.getByText(/Cierra con bloqueos/)).toBeVisible()

    // The drill is saved and shows up in the progress hub.
    await page.goto('/progress.html')
    await expect(page.getByText('Práctica oral')).toBeVisible()
    await expect(page.getByRole('link', { name: /Standup/ })).toContainText('1×')
    await expect(page.getByRole('link', { name: /Entrevista/ })).toContainText('Sin datos')
  })
})

test.describe('interview simulator', () => {
  test('answers one question and produces a rubric report', async ({ page }) => {
    // Fake the browser recognizer so the spoken-delivery path can run headless.
    await page.addInitScript(() => {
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
            const result = { 0: { transcript, confidence: 0.9 }, isFinal, length: 1 }
            this.onresult?.({ resultIndex: 0, results: { 0: result, length: 1 } })
          }
          setTimeout(() => emit('yesterday i shipped', false), 300)
          setTimeout(() => emit('yesterday i shipped the cache fix', true), 1800)
          setTimeout(() => this.onend?.(), 2200)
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
    })

    await page.goto('/interview.html')
    await page.getByRole('button', { name: /Empezar simulacro/ }).click()
    await expect(page.getByText(/Pregunta 1 \//)).toBeVisible()

    await page.getByRole('button', { name: /Dictar/ }).click()
    await expect(page.getByText(/Entrega:/)).toBeVisible({ timeout: 10_000 })
    await expect(page.getByRole('textbox', { name: 'Tu respuesta' })).toHaveValue(/cache fix/)

    await page.getByRole('button', { name: /Enviar respuesta/ }).click()
    await expect(page.getByText(/Pregunta 2 \//)).toBeVisible()

    await page.getByRole('button', { name: /Terminar ahora/ }).click()
    await expect(page.getByText('Informe del simulacro')).toBeVisible()
    await expect(page.getByText(/Entrega hablada/)).toBeVisible()
    await expect(page.getByText('Para mejorar')).toBeVisible()
    await page.locator('details summary').first().click()
    await expect(page.getByText('Contexto', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: /Repetir simulacro/ })).toBeVisible()

    // The report is remembered as speaking practice.
    await page.goto('/progress.html')
    await expect(page.getByText('Práctica oral')).toBeVisible()
    await expect(page.getByRole('link', { name: /Entrevista/ })).toContainText('1×')
  })
})

test.describe('onboarding', () => {
  test('walks a new learner from the landing to the dashboard', async ({ page }) => {
    await page.goto('/index.html')
    await expect(page.getByText('Matrícula')).toBeVisible()

    await page.getByLabel('Tu nombre (opcional)').fill('Nova')
    await page.getByRole('button', { name: 'Continuar' }).click()

    for (let question = 0; question < 4; question += 1) {
      await page.locator(`[data-diag-option="${question}"]`).first().click()
    }
    await expect(page.getByText(/Nivel estimado:/)).toBeVisible()
    await page.getByRole('button', { name: 'Continuar' }).click()

    await page.getByRole('button', { name: /Ruta completa/ }).click()
    await page.getByRole('button', { name: /Probar un ejercicio/ }).click()
    await page.getByRole('button', { name: 'Que dos procesos podrían pisarse los datos' }).click()
    await expect(page.getByText(/se protege con locks/)).toBeVisible()
    await page.getByRole('button', { name: 'Ver mi plan' }).click()
    await page.getByRole('button', { name: 'Empezar con mi plan' }).click()

    await expect(page.getByText(/^Hola, Nova/)).toBeVisible()
    await expect(page.getByText('Matrícula', { exact: true })).toBeHidden()
    expect(
      await page.evaluate(() => localStorage.getItem('runtimeenglish_onboarding_draft_v1')),
    ).toBeNull()
  })
})

test.describe('video library', () => {
  test('opens a video and searches its transcript', async ({ page }) => {
    await page.goto('/learn.html')
    await expect(page.getByRole('heading', { name: 'Biblioteca de videos' })).toBeVisible()

    await openVideo(page)
    await expect(page.getByText(/Subtítulos originales de YouTube/)).toBeVisible()

    await page.getByRole('searchbox', { name: /Buscar en la transcripción/ }).fill('listen')
    await expect(page.getByText(/Ninguna línea coincide/)).toBeHidden()
  })
})

test.describe('player sync and accessibility', () => {
  test('highlights the active cue from the player time and seeks on click', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as Record<string, unknown>
      w.__ytTime = 0
      w.__ytSeek = -1
      class FakePlayer {
        playVideo() {}
        pauseVideo() {}
        seekTo(seconds: number) {
          w.__ytSeek = seconds
        }
        getCurrentTime() {
          return Number(w.__ytTime ?? 0)
        }
        setPlaybackRate() {}
        destroy() {}
      }
      w.YT = { Player: FakePlayer }
    })

    await page.goto('/learn.html')
    await openVideo(page)

    await page.evaluate(() => {
      ;(window as unknown as Record<string, unknown>).__ytTime = 95
    })
    await expect(page.getByText('Well, this is the national art of the U.K.')).toBeVisible()

    await page.getByRole('button', { name: /Ir a: We complain about the weather/ }).click()
    const seek = await page.evaluate(() => (window as unknown as Record<string, unknown>).__ytSeek)
    expect(Number(seek)).toBeCloseTo(98.98, 1)
  })

  test('shows the phone mini-player only when the player scrolls away', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.addInitScript(() => {
      const w = window as unknown as Record<string, unknown>
      w.__ytTime = 0
      class FakePlayer {
        playVideo() {}
        pauseVideo() {}
        seekTo() {}
        getCurrentTime() {
          return Number(w.__ytTime ?? 0)
        }
        setPlaybackRate() {}
        destroy() {}
      }
      w.YT = { Player: FakePlayer }
    })

    await page.goto('/learn.html')
    await openVideo(page)

    const miniplayer = page.locator('[data-video-miniplayer]')
    await expect(miniplayer).toBeHidden()

    await page.evaluate(() => window.scrollTo({ top: 1600, behavior: 'instant' as ScrollBehavior }))
    await expect(miniplayer).toBeVisible()
    await expect(miniplayer.getByRole('button', { name: 'Reproducir' })).toBeVisible()
    await page.screenshot({ path: '/tmp/opencode/videolab-mobile.png' })

    // No active cue under the fake player, so the caption button is named by
    // its content (the lesson title + clock), not by an "Ir a:" aria-label.
    await miniplayer
      .getByRole('button', { name: /How to Speak So That People Want to Listen/ })
      .click()
    await expect(miniplayer).toBeHidden()
  })

  test('all visible buttons have an accessible name', async ({ page }) => {
    await page.goto('/learn.html')
    const unnamed = await page.locator('button').evaluateAll((buttons) =>
      buttons
        .filter((button) => {
          const label = button.getAttribute('aria-label') ?? button.textContent?.trim() ?? ''
          return label.length === 0
        })
        .map((button) => button.outerHTML.slice(0, 120)),
    )
    expect(unnamed).toEqual([])
  })
})

test.describe('self-study', () => {
  test('the resource directory filters and searches', async ({ page }) => {
    await page.goto('/learn.html')
    await expect(page.getByRole('heading', { name: /Aprende a tu ritmo/ })).toBeVisible()
    await page.getByRole('tab', { name: /Recursos/ }).click()

    const resources = page.locator('#learn-panel-resources')

    await resources.getByRole('button', { name: 'YouTube', exact: true }).click()
    await expect(resources.getByText('BBC Learning English (YouTube)')).toBeVisible()
    await expect(resources.getByText('YouGlish')).toBeHidden()

    await resources.getByRole('button', { name: 'Todos', exact: true }).click()
    await resources.getByRole('searchbox').fill('youglish')
    await expect(resources.getByText('YouGlish')).toBeVisible()
  })

  test('deep links open a self-study tab', async ({ page }) => {
    await page.goto('/learn.html#resources')
    await expect(page.getByRole('tab', { name: /Recursos/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(page.locator('#learn-panel-resources')).toBeVisible()
    await expect(page.locator('#learn-panel-videos')).toBeHidden()
  })
})

test.describe('daily route and offline mode', () => {
  test('shows a short routine above the video library', async ({ page }) => {
    await page.goto('/learn.html')
    await expect(page.getByText('Rutina de hoy')).toBeVisible()
    await expect(page.getByLabel(/Empezar paso 1/)).toBeVisible()
  })

  test('switches to transcript mode and keeps studying without network', async ({
    page,
    context,
  }) => {
    await page.goto('/learn.html')
    await openVideo(page)
    await page.getByRole('button', { name: 'Más opciones' }).click()
    await page.getByRole('menuitem', { name: 'Sin conexión' }).click()

    await expect(page.getByText('Modo transcripción', { exact: true })).toBeVisible()
    await expect(page.getByText(/Subtítulos originales de YouTube/)).toBeVisible()

    await context.setOffline(true)
    await expect(page.getByText('Comprensión del video', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: /Ir a:/ }).first()).toBeVisible()
  })
})
