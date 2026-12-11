import { expect, test } from '@playwright/test'

const SESSION_SLUG = 'system-design-bajo-presion'
// The speak exercise in m9-l3 (kept in sync with the curriculum).
const SPOKEN_ANSWER =
  'The main bottleneck would be the database, so I would add a cache and a read replica.'

test('the local STT engine transcribes a speak exercise when SpeechRecognition is missing', async ({
  browser,
}) => {
  // Recording has a 10 s window and CI is slower.
  test.setTimeout(180_000)
  // No service worker: its precache would bypass page.route for the model chunk.
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
  })
  const page = await context.newPage()

  // Brave-like: the Web Speech constructor exists nowhere.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true })
    Object.defineProperty(window, 'webkitSpeechRecognition', {
      value: undefined,
      configurable: true,
    })
    Object.defineProperty(window, 'MediaRecorder', {
      value: class {
        mimeType = 'audio/webm'
        ondataavailable: ((event: { data: Blob }) => void) | null = null
        onstop: (() => void) | null = null
        start() {}
        stop() {
          this.ondataavailable?.({ data: new Blob(['fake'], { type: 'audio/webm' }) })
          this.onstop?.()
        }
      },
      configurable: true,
    })
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }),
      },
      configurable: true,
    })
    Object.defineProperty(window, 'AudioContext', {
      value: class {
        async decodeAudioData() {
          const samples = new Float32Array(16_000).fill(0.2)
          return { sampleRate: 16_000, getChannelData: () => samples }
        }
        async close() {}
      },
      configurable: true,
    })
  })

  // Only the Whisper model is mocked: recording, decoding and the engine
  // plumbing are the real code.
  await page.route('**/_astro/transformers.web.*.js', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/javascript',
      body: `export async function pipeline() {
        return async () => ({ text: ${JSON.stringify(SPOKEN_ANSWER)} })
      }`,
    }),
  )

  await page.addInitScript(() => {
    localStorage.setItem(
      'runtimeenglish_v3',
      JSON.stringify({ settings: { onboarded: true, name: 'Dev', theme: 'dark' } }),
    )
    localStorage.setItem('runtimeenglish_changelog_seen_v1', '999.0.0')
    localStorage.setItem('runtimeenglish_dark_default_v2', '1')
  })

  // networkidle can starve the island on a slow CI runner (prefetch storm).
  await page.goto(`/session/${SESSION_SLUG}.html`, { waitUntil: 'domcontentloaded' })
  await expect(page.locator('#practica h3').first()).toBeVisible({ timeout: 60_000 })

  // Jump to the speak exercise through the exercise dots.
  const dots = page.locator('#practica fieldset button')
  const count = await dots.count()
  let found = false
  for (let index = 0; index < count && !found; index += 1) {
    await dots.nth(index).click()
    for (let attempt = 0; attempt < 6 && !found; attempt += 1) {
      found =
        (await page
          .getByRole('button', { name: /Practicar pronunciación con micrófono/ })
          .count()) > 0
      if (!found) await page.waitForTimeout(120)
    }
  }
  expect(found, 'speak exercise not found').toBe(true)

  await page.getByRole('button', { name: /Transcribir en local/ }).click()

  await expect(page.getByText(/Detectado:/)).toContainText(/read replica/, { timeout: 30_000 })
  await expect(page.getByText(/Correcto|Correct/).first()).toBeVisible({ timeout: 15_000 })

  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = localStorage.getItem('runtimeenglish_v3')
        const stored = raw ? JSON.parse(raw) : {}
        return {
          attempts: stored.attempts?.['m9-l3-e4'] ?? 0,
          completed: Boolean(stored.completedExercises?.['m9-l3-e4']),
          retention: Boolean(stored.retentionChecks?.['m9-l3-e4:1']),
        }
      }),
    )
    .toMatchObject({ attempts: 1, completed: true, retention: true })

  await context.close()
})
