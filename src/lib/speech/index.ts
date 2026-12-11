import { emitToast } from '../toast'
import {
  hasUsableWebVoice,
  noteSpeechCancel,
  preferredWebVoiceIsRemote,
  primeWebVoices,
  speakNative,
  speakWeb,
  stopNativeSpeech,
  warmNativeVoices,
} from './browser'
import {
  getGooglePhraseStatus,
  isGooglePhraseReady,
  prefetchGooglePhrase,
  speakWithGoogle,
  stopGooglePlayback,
} from './google'
import {
  canAutoLoadKokoroInBackground,
  getKokoroDiagnostics,
  getKokoroPhraseStatus,
  getKokoroStatus,
  isKokoroLoading,
  isKokoroReady,
  kokoroIsCached,
  loadKokoro,
  markKokoroAutoInitStarted,
  maybeWarmKokoroInBackground,
  prepareKokoroPhrase,
  prewarmKokoroPhrases,
  speakWithKokoro,
  stopKokoroPlayback,
  subscribeKokoroPhraseStatus,
  subscribeKokoroStatus,
} from './kokoro'
import { bumpPhraseStatus, subscribePhraseStatus } from './phraseStatus'
import {
  getPiperPhraseStatus,
  loadPiper,
  prefetchPiperPhrase,
  speakWithPiper,
  stopPiperPlayback,
} from './piper'
import { getSpeechEngine, isNativePlatform, isSpeechEnabled, normalizeSpeechText } from './platform'
import type { SpeechStyle } from './types'
import { clearAllSpeakStates, setSpeaking, setSpeakLoading } from './ui'
import { TTS_LINE_TIMEOUT_MS, ttsAttemptDeadlineMs, withFallback, withTimeout } from './watchdog'

export { getWebVoices } from './browser'
export {
  getLocalAsrStatus,
  loadLocalAsr,
  localAsrSupported,
  stopLocalCapture,
  subscribeLocalAsrStatus,
} from './localAsr'
export type { WordDiff, WordDiffToken } from './match'
export { pickBestAlternative, speechMatchScore, wordDiff } from './match'
export {
  getPiperStatus,
  loadPiper,
  PIPER_VOICE,
  stopPiperPlayback,
  subscribePiperStatus,
} from './piper'
export {
  getSpeechEngine,
  getSpeechLanguage,
  getSpeechRate,
  isBraveBrowser,
  isNativePlatform,
  isSpeechEnabled,
} from './platform'
export { previewVoice, stopTts } from './preview'
export {
  ensureMicrophonePermission,
  getMicrophonePermissionStatus,
  isMicLevelMeterSupported,
  isSpeechRecognitionSupported,
  recognizeOnce,
  releaseMicStream,
  startMicLevelMeter,
  stopSpeechRecognition,
  warmSpeechRecognition,
} from './recognition'
export type { KokoroStatus, SpeechRecognitionResult, SpeechStyle } from './types'
export {
  getKokoroDiagnostics,
  getKokoroPhraseStatus,
  getKokoroStatus,
  kokoroIsCached,
  loadKokoro,
  maybeWarmKokoroInBackground,
  subscribeKokoroPhraseStatus,
  subscribeKokoroStatus,
}

/** First phrases of a session are generated with priority; the rest are queued. */
const SESSION_PRIORITY_PHRASES = 3
/** Bound bulk warming so opening a lesson never queues hundreds of generations/downloads. */
const SESSION_WARM_LIMIT = 24
/** Google downloads small MP3s through a bounded queue, so we can warm a whole lesson. */
const GOOGLE_WARM_LIMIT = 160

const KOKORO_AUTOLOAD_IDLE_TIMEOUT_MS = 6_000
const KOKORO_AUTOLOAD_FALLBACK_DELAY_MS = 2_500
const VOICES_INIT_AUTOLOAD_DELAY_MS = 1_200
const KOKORO_WIFI_PREFETCH_DELAY_MS = 4_000

if (import.meta.env.DEV && typeof window !== 'undefined') {
  ;(
    window as Window & { getKokoroDiagnostics?: typeof getKokoroDiagnostics }
  ).getKokoroDiagnostics = getKokoroDiagnostics
}

let kokoroReadyNoticeShown = false

function notifyKokoroReadyOnce(): void {
  if (kokoroReadyNoticeShown || getSpeechEngine() !== 'kokoro') return
  kokoroReadyNoticeShown = true
  emitToast('Voz HQ lista. Se usará en la próxima reproducción.', 'info')
}

export type SpeechPhraseStatus = { ready: number; total: number }

// Kokoro publishes its own phrase-status events; bridge them into the shared signal.
if (typeof window !== 'undefined') {
  subscribeKokoroPhraseStatus(() => bumpPhraseStatus())
}

export function subscribeSpeechPhraseStatus(listener: () => void): () => void {
  return subscribePhraseStatus(listener)
}

/** Readiness of the exact phrases for the currently selected TTS engine. */
export function getSpeechPhraseStatus(texts: string[]): SpeechPhraseStatus {
  if (typeof window === 'undefined') return { ready: 0, total: 0 }
  const engine = getSpeechEngine()
  if (engine === 'kokoro') return getKokoroPhraseStatus(texts)
  if (engine === 'google') return getGooglePhraseStatus(texts)
  if (engine === 'piper') return getPiperPhraseStatus(texts)
  // With no host voice, the default engine plays through Google online; report
  // its real readiness so the UI shows preparation instead of a false "ready".
  if (shouldWarmGoogleAsWebFallback()) return getGooglePhraseStatus(texts)
  // The device voice is always available: there is nothing to pre-generate.
  return { ready: texts.length, total: texts.length }
}

/** Pre-generate on-screen phrases so the first tap on them is instant. */
export function warmSpeechPhrases(texts: string[]): void {
  if (typeof window === 'undefined' || !isSpeechEnabled() || texts.length === 0) return
  try {
    const engine = getSpeechEngine()
    if (engine === 'kokoro') prewarmKokoroPhrases(texts)
    else if (engine === 'google')
      texts.forEach((text) => {
        prefetchGooglePhrase(text, true)
      })
    else if (engine === 'piper')
      texts.forEach((text) => {
        prefetchPiperPhrase(text)
      })
    else if (shouldWarmGoogleAsWebFallback()) {
      texts.forEach((text) => {
        prefetchGooglePhrase(text, true)
      })
    }
  } catch {
    // Warmup is best effort.
  }
}

/**
 * Start preparing one exact phrase right away (user intent or next dialogue line).
 * Works for every engine: Kokoro generates audio, Google/Piper download/generate
 * and cache it, and the system voice just resolves once and is reused.
 */
export function primeSpeechPhrase(text: string): void {
  if (typeof window === 'undefined') return
  if (!isSpeechEnabled()) return
  try {
    switch (getSpeechEngine()) {
      case 'kokoro':
        // Never trigger a heavy uncached model download just by opening a lesson on native.
        if (isNativePlatform() && !kokoroIsCached()) return
        prepareKokoroPhrase(text)
        break
      case 'google':
        // This is an explicit intent (tap or next line), so jump the queue.
        prefetchGooglePhrase(text, true)
        break
      case 'piper':
        // Phrase generation is a no-op until the engine is loaded. Start the
        // gated load here so the first Piper tap does not pay for the bundle.
        if (!isNativePlatform() && canPrefetchModelOnCurrentConnection()) {
          void loadPiper().catch(() => {})
        }
        prefetchPiperPhrase(text)
        break
      default:
        if (canUseWebSpeech()) primeWebVoices()
        warmNativeVoices()
        if (shouldWarmGoogleAsWebFallback()) prefetchGooglePhrase(text, true)
        break
    }
    bumpPhraseStatus()
  } catch {
    // Priming is best effort.
  }
}

function canPrefetchModelOnCurrentConnection(): boolean {
  if (typeof navigator === 'undefined') return false
  const connection = (
    navigator as Navigator & {
      connection?: { type?: string; saveData?: boolean; effectiveType?: string }
    }
  ).connection
  if (!connection) return !isNativePlatform()
  if (connection.saveData) return false
  if (connection.type && connection.type !== 'wifi' && connection.type !== 'ethernet') return false
  if (connection.effectiveType && /^(slow-)?2g$/.test(connection.effectiveType)) return false
  return true
}

/** Warm everything a conversation needs: system voices, HQ engine and the exact lines. */
export function warmConversationPhrases(texts: string[]): void {
  if (typeof window === 'undefined') return
  if (!isSpeechEnabled() || texts.length === 0) return
  try {
    if (canUseWebSpeech()) primeWebVoices()
    warmNativeVoices()
    warmSpeechPhrases(texts)
    // Prime the first lines immediately so the dialogue starts without waiting.
    for (const text of texts.slice(0, 3)) primeSpeechPhrase(text)
    // On native, avoid a heavy uncached model download just by opening a lesson.
    if (getSpeechEngine() === 'kokoro' && !(isNativePlatform() && !kokoroIsCached())) {
      void loadKokoro().catch(() => {})
    }
    if (
      getSpeechEngine() === 'piper' &&
      !isNativePlatform() &&
      canPrefetchModelOnCurrentConnection()
    ) {
      void loadPiper().catch(() => {})
    }
  } catch {
    // Warmup is best effort.
  }
}

/**
 * Warm every phrase a lesson can speak with the engine the learner actually uses.
 * Voice resolution is always cheap; audio generation is limited to the cache size
 * and never forces a heavy uncached model download on native.
 */
export function warmSessionPhrases(texts: string[]): void {
  if (typeof window === 'undefined') return
  if (!isSpeechEnabled() || texts.length === 0) return
  try {
    // The system/native voice is instant once resolved, regardless of the engine.
    if (canUseWebSpeech()) primeWebVoices()
    warmNativeVoices()

    const selected = texts.slice(0, SESSION_WARM_LIMIT)
    const engine = getSpeechEngine()

    if (engine === 'kokoro') {
      // Opening a lesson must not trigger a 90 MB download on native.
      if (!(isNativePlatform() && !kokoroIsCached())) void loadKokoro().catch(() => {})
      for (const text of selected.slice(0, SESSION_PRIORITY_PHRASES)) primeSpeechPhrase(text)
      prewarmKokoroPhrases(selected.slice(SESSION_PRIORITY_PHRASES))
      return
    }

    if (engine === 'google') {
      // Con la cola limitada ya no saturamos la red: en conexión sana se calienta
      // TODA la sesión (hasta el límite de caché); en conexión lenta, las primeras.
      const bulk = canPrefetchModelOnCurrentConnection()
      const limit = bulk ? GOOGLE_WARM_LIMIT : SESSION_WARM_LIMIT
      const googleTexts = texts.slice(0, limit)
      googleTexts.slice(0, SESSION_PRIORITY_PHRASES).forEach((text) => {
        prefetchGooglePhrase(text, true)
      })
      googleTexts.slice(SESSION_PRIORITY_PHRASES).forEach((text) => {
        prefetchGooglePhrase(text)
      })
      bumpPhraseStatus()
      return
    }

    if (engine === 'piper') {
      // prefetchPiperPhrase is a no-op until the model is loaded; load it here only
      // when it is safe and the learner explicitly selected Piper.
      if (!isNativePlatform() && canPrefetchModelOnCurrentConnection()) {
        void loadPiper().catch(() => {})
      }
      for (const text of selected) prefetchPiperPhrase(text)
      bumpPhraseStatus()
      return
    }

    // Default `system` engine: with no host voice, Google is the real playback
    // path. Warm its audio just like the explicit Google engine so the first tap
    // is instant, while keeping the same cache/bandwidth bounds.
    if (shouldWarmGoogleAsWebFallback()) {
      const googleTexts = texts.slice(
        0,
        canPrefetchModelOnCurrentConnection() ? GOOGLE_WARM_LIMIT : SESSION_WARM_LIMIT,
      )
      googleTexts.slice(0, SESSION_PRIORITY_PHRASES).forEach((text) => {
        prefetchGooglePhrase(text, true)
      })
      googleTexts.slice(SESSION_PRIORITY_PHRASES).forEach((text) => {
        prefetchGooglePhrase(text)
      })
    }

    bumpPhraseStatus()
  } catch {
    // Warmup is best effort: never break the lesson.
  }
}

/** Awaitable single line, used to play a dialogue in order with natural pauses. */
export async function speakLine(text: string, style?: SpeechStyle): Promise<void> {
  const cleanText = normalizeSpeechText(text)
  if (!cleanText || !isSpeechEnabled()) return
  warmSpeechEngine()
  // A hung voice must never hold back a dialogue or an exercise. Bound the whole
  // line and cancel any stuck native queue when the deadline is reached.
  await withFallback<void>(playSpeech(cleanText, null, style), TTS_LINE_TIMEOUT_MS, undefined, () =>
    stopSpeech(),
  )
}

function canUseWebSpeech(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

/**
 * On web with the default `system` engine, playback falls through to the fast
 * online voice when the browser exposes no usable host voice (Brave/Linux) or
 * only a network-backed one (slower first word than a cached MP3). Warm Google's
 * audio in those cases so the first tap plays instantly. Native platforms use
 * their own voice and skip this.
 */
function shouldWarmGoogleAsWebFallback(): boolean {
  return (
    !isNativePlatform() &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    (!hasUsableWebVoice() || preferredWebVoiceIsRemote())
  )
}

function requestIdleOrTimeout(
  callback: () => void,
  timeoutMs: number,
  fallbackDelayMs: number,
): void {
  if (typeof window === 'undefined') return

  const requestIdle = (
    window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => void
    }
  ).requestIdleCallback

  if (typeof requestIdle === 'function') {
    requestIdle(callback, { timeout: timeoutMs })
    return
  }

  setTimeout(callback, fallbackDelayMs)
}

function notifySpeechUnavailableAfterBrowserFailure(): void {
  emitToast(
    kokoroIsCached()
      ? 'La voz del navegador falló. Carga o usa la voz HQ (Kokoro) en Ajustes.'
      : 'La voz del navegador no está disponible (común en Brave). Descarga y usa la voz HQ (Kokoro) en Ajustes → Pronunciación.',
    'error',
  )
}

export function warmSpeechEngine(): void {
  if (typeof window === 'undefined') return

  try {
    const engine = getSpeechEngine()
    if (isSpeechEnabled() && canUseWebSpeech()) {
      primeWebVoices()
    }
    // Resolving the native voice on the first tap otherwise adds a plugin
    // round-trip to the very first utterance (and to every accent change).
    if (isSpeechEnabled()) warmNativeVoices()

    // Warm/load Kokoro eagerly on user intent when HQ voice is selected.
    // This reduces first-play latency (download/init/warm) compared to waiting for click playback.
    if (engine === 'kokoro') {
      if (!isKokoroReady() && !isKokoroLoading()) {
        void loadKokoro().catch(() => {})
      } else {
        maybeWarmKokoroInBackground()
      }
    }

    // Piper's engine bundle is large; load it only when selected, on a
    // connection where downloading it is reasonable, and never on native.
    if (engine === 'piper' && !isNativePlatform() && canPrefetchModelOnCurrentConnection()) {
      void loadPiper().catch(() => {})
    }
  } catch {
    // Warmup is best-effort and must never break user interaction.
  }
}

export function stopSpeech(): void {
  if (typeof window === 'undefined') return

  stopKokoroPlayback()
  stopPiperPlayback()
  stopGooglePlayback()

  try {
    const synth = window.speechSynthesis
    // Cancelling an idle queue only marks it dirty: the next utterance then
    // waits 40 ms to dodge Chromium's cancel race. First taps on a quiet queue
    // should speak right away, so cancel only when something is actually queued.
    if (synth && (synth.speaking || synth.pending)) {
      synth.cancel()
      noteSpeechCancel()
    }
  } catch {
    // Ignore browser synthesis shutdown errors.
  }

  // Reset previous button states before starting a new playback.
  clearAllSpeakStates()

  if (isNativePlatform()) {
    void stopNativeSpeech()
  }
}

export function maybeAutoLoadKokoro(): void {
  if (typeof window === 'undefined') return
  if (!canAutoLoadKokoroInBackground()) return

  // Only preload when the user explicitly selected Kokoro as engine.
  // Background preloading (even if cached) can be CPU/memory heavy on mobile/WebView.
  if (getSpeechEngine() !== 'kokoro') return

  markKokoroAutoInitStarted()

  const start = () => {
    void loadKokoro().catch((error) => console.warn('Kokoro auto-load failed', error))
  }

  requestIdleOrTimeout(start, KOKORO_AUTOLOAD_IDLE_TIMEOUT_MS, KOKORO_AUTOLOAD_FALLBACK_DELAY_MS)
}

export function initVoices(): void {
  if (typeof window === 'undefined') return

  if (canUseWebSpeech()) {
    primeWebVoices()
  }

  // If HQ engine is selected and cached, preload later in a non-blocking way.
  setTimeout(() => {
    try {
      maybeAutoLoadKokoro()
    } catch {
      // Ignore background preload failures during init.
    }
  }, VOICES_INIT_AUTOLOAD_DELAY_MS)

  // First run with HQ selected: fetch the model in the background only on an
  // unmetered connection, so the very first tap is not a ~92 MB download.
  if (getSpeechEngine() === 'kokoro' && !kokoroIsCached()) {
    window.setTimeout(() => {
      try {
        if (!canPrefetchModelOnCurrentConnection()) return
        if (getSpeechEngine() !== 'kokoro' || kokoroIsCached()) return
        void loadKokoro().catch(() => {})
      } catch {
        // Ignore background prefetch failures during init.
      }
    }, KOKORO_WIFI_PREFETCH_DELAY_MS)
  }
}

async function tryKokoroPlayback(text: string, button?: HTMLElement | null): Promise<boolean> {
  if (!isKokoroReady()) return false

  setSpeakLoading(button, true)
  setSpeaking(button, true)

  const handled = await speakWithKokoro(text, button).catch(() => false)
  if (!handled) {
    setSpeakLoading(button, false)
  }

  return handled
}

/** Bounded Google playback, shared by the system fallback and the Google engine. */
function tryOnlinePlayback(text: string, button?: HTMLElement | null): Promise<boolean> {
  // Offline: don't make the learner wait for a request that cannot succeed.
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return Promise.resolve(false)
  }
  return withFallback(
    speakWithGoogle(text, button).catch(() => false),
    ttsAttemptDeadlineMs(text),
    false,
    () => stopSpeech(),
  )
}

async function playWithSystemVoice(
  text: string,
  button?: HTMLElement | null,
  style?: SpeechStyle,
  allowOnlineFallback = true,
): Promise<boolean> {
  if (isNativePlatform()) {
    const handledByNative = await speakNative(text, button, style).catch(() => false)
    if (handledByNative) return true
    // Some devices have no English TTS data: the online voice still works there.
    return allowOnlineFallback ? tryOnlinePlayback(text, button) : false
  }

  // If this exact line is already downloaded, playing the MP3 starts faster
  // than booting a host voice (and keeps play() inside the tap's activation on
  // mobile). The device voice stays the offline path below.
  if (isGooglePhraseReady(text) && (await tryOnlinePlayback(text, button))) return true

  // Skip Web Speech when the browser has no English voice available right now.
  // Waiting for a `voiceschanged` event that may never fire made the first tap
  // feel dead on Brave/Linux; the online voice below is both fast and dependable.
  if (hasUsableWebVoice()) {
    const webHandled = await speakWeb(text, button, style).catch(() => false)
    if (webHandled) return true
  }

  // Brave/Linux often has no Web Speech voices: use the fast online voice first.
  if (await tryOnlinePlayback(text, button)) return true

  // Last resort: a Kokoro model that is already loaded (never wait for download).
  return tryKokoroPlayback(text, button)
}

async function playSpeech(
  text: string,
  button?: HTMLElement | null,
  style?: SpeechStyle,
): Promise<void> {
  const engine = getSpeechEngine()

  if (engine === 'google') {
    if (await tryOnlinePlayback(text, button)) return
    if (isNativePlatform()) {
      // Online failed (blocked endpoint/offline): use the device's own voice.
      if (await playWithSystemVoice(text, button, style, false)) return
      if (await tryKokoroPlayback(text, button)) return
      setSpeaking(button, false)
      setSpeakLoading(button, false)
      emitToast('No se pudo reproducir la voz online ni la del dispositivo.', 'error')
      return
    }
    if (hasUsableWebVoice()) {
      const handledByWeb = await speakWeb(text, button, style).catch(() => false)
      if (handledByWeb) return
    }
    if (await tryKokoroPlayback(text, button)) return
    setSpeaking(button, false)
    setSpeakLoading(button, false)
    emitToast('No se pudo reproducir la voz online. Revisa tu conexión.', 'error')
    return
  }

  if (engine === 'piper') {
    const handledByPiper = await withFallback(
      speakWithPiper(text, button, style).catch(() => false),
      ttsAttemptDeadlineMs(text),
      false,
      () => stopSpeech(),
    )
    if (handledByPiper) return
    // Si Piper falla (sin red para la voz), usamos la voz del dispositivo.
    const handledBySystem = await playWithSystemVoice(text, button, style).catch(() => false)
    if (!handledBySystem) {
      setSpeaking(button, false)
      setSpeakLoading(button, false)
      emitToast('No se pudo reproducir la voz Piper ni la del dispositivo.', 'error')
    }
    return
  }

  if (engine === 'kokoro') {
    if (!isKokoroReady()) {
      // Load (or attach to the in-flight load) in the background. The tap never waits for it.
      void loadKokoro()
        .then((ok) => {
          if (ok) notifyKokoroReadyOnce()
        })
        .catch(() => {})
    }

    if (isKokoroReady()) {
      const handledByKokoro = await withFallback(
        speakWithKokoro(text, button).catch(() => false),
        ttsAttemptDeadlineMs(text),
        false,
        () => stopSpeech(),
      )
      if (handledByKokoro) return
    }

    // HQ model not ready (or generation failed): play immediately with the system voice.
    const handledBySystem = await playWithSystemVoice(text, button, style).catch(() => false)
    if (!handledBySystem) {
      setSpeaking(button, false)
      setSpeakLoading(button, false)
      emitToast('No se pudo reproducir la voz del sistema ni la voz HQ.', 'error')
    }
    return
  }

  if (isNativePlatform()) {
    // Native voice first; online voice covers devices without English TTS data.
    const handled = await playWithSystemVoice(text, button, style).catch(() => false)
    if (!handled) {
      setSpeaking(button, false)
      setSpeakLoading(button, false)
      emitToast('No se pudo reproducir la voz nativa ni la online.', 'error')
    }
    return
  }

  // Default "system" engine on web: try a real device voice if one exists,
  // then the fast online voice (which also covers browsers with zero voices),
  // then an already-loaded Kokoro model. Every step is time-bounded.
  const handledBySystem = await playWithSystemVoice(text, button, style).catch(() => false)
  if (handledBySystem) return

  setSpeaking(button, false)
  setSpeakLoading(button, false)
  notifySpeechUnavailableAfterBrowserFailure()
}

export function speak(text: string, button?: HTMLElement | null, style?: SpeechStyle): void {
  if (typeof window === 'undefined') return

  const cleanText = normalizeSpeechText(text)
  if (!cleanText || !isSpeechEnabled()) return

  // Stop any previous line and reset button states before showing the spinner.
  stopSpeech()
  setSpeakLoading(button, true)
  warmSpeechEngine()

  void withTimeout(playSpeech(cleanText, button, style), TTS_LINE_TIMEOUT_MS + 2_000, () =>
    stopSpeech(),
  )
    .catch(() => {
      setSpeaking(button, false)
      setSpeakLoading(button, false)
      emitToast(
        'No se pudo reproducir el audio. Prueba otra voz en Ajustes (Google/Kokoro).',
        'error',
      )
    })
    .finally(() => {
      // Keep "playing" icon/state while audio is speaking; clear only loading.
      setSpeakLoading(button, false)
    })
}
