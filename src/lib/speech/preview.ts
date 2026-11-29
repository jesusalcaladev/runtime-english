import {
  getWebVoices,
  noteSpeechCancel,
  speakNative,
  stopNativeSpeech,
  ttsStartTimeoutForVoice,
} from './browser'
import { speakWithGoogle, stopGooglePlayback } from './google'
import { isKokoroReady, speakWithKokoro, stopKokoroPlayback } from './kokoro'
import { getPiperStatus, speakWithPiper, stopPiperPlayback } from './piper'
import {
  getPreferredVoiceName,
  getSpeechEngine,
  getSpeechLanguage,
  getSpeechPitch,
  getSpeechRate,
  isNativePlatform,
} from './platform'
import { ttsAttemptDeadlineMs, withFallback } from './watchdog'

/** Detiene cualquier reproducción en curso (web y nativa). */
export async function stopTts(): Promise<void> {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel()
      noteSpeechCancel()
    } catch {
      // Best effort.
    }
  }
  await stopNativeSpeech()
  stopPiperPlayback()
  stopGooglePlayback()
  stopKokoroPlayback()
}

function playOnlinePreview(text: string): Promise<boolean> {
  return withFallback(
    speakWithGoogle(text).catch(() => false),
    ttsAttemptDeadlineMs(text),
    false,
    () => stopGooglePlayback(),
  )
}

/**
 * Muestra con la voz del navegador. `onstart` es la señal de éxito: el audio ya
 * se oye aunque la frase todavía no haya terminado.
 */
async function playWebPreview(text: string, voiceName?: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false

  const voices = await getWebVoices(300)
  const english = voices.filter((voice) => voice.lang.toLowerCase().startsWith('en'))
  if (english.length === 0) return false

  const wanted = (voiceName ?? getPreferredVoiceName() ?? '').trim().toLowerCase()
  const language = getSpeechLanguage().toLowerCase()
  const voice =
    (wanted ? english.find((item) => item.name.toLowerCase() === wanted) : undefined) ??
    english.find((item) => item.lang.toLowerCase() === language) ??
    english[0]

  // Chromium descarta una utterance dicha en la misma tarea que cancel(). Como
  // stopTts() acaba de cancelar, esperamos un frame (≈16 ms) antes de hablar;
  // esperar más solo añadía retardo perceptible a la muestra.
  await new Promise<void>((resolve) => {
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => resolve())
      return
    }
    window.setTimeout(resolve, 30)
  })

  let utterance: SpeechSynthesisUtterance
  try {
    utterance = new SpeechSynthesisUtterance(text)
  } catch {
    return false
  }

  utterance.voice = voice
  utterance.lang = voice.lang || getSpeechLanguage()
  utterance.rate = getSpeechRate()
  utterance.pitch = getSpeechPitch()
  utterance.volume = 1

  const startTimeout = ttsStartTimeoutForVoice(voice)
  const spoke = await withFallback(
    new Promise<boolean>((resolve) => {
      let settled = false
      const finish = (ok: boolean) => {
        if (settled) return
        settled = true
        resolve(ok)
      }
      utterance.onstart = () => finish(true)
      utterance.onend = () => finish(true)
      utterance.onerror = () => finish(false)
      try {
        window.speechSynthesis.speak(utterance)
        window.speechSynthesis.resume()
      } catch {
        finish(false)
      }
    }),
    startTimeout + 1_000,
    false,
    () => {
      try {
        window.speechSynthesis.cancel()
        noteSpeechCancel()
      } catch {
        // Best effort.
      }
    },
  )
  if (!spoke) {
    // Una utterance cancelada por nuestro plazo no debe quedar sonando después.
    try {
      window.speechSynthesis.cancel()
      noteSpeechCancel()
    } catch {
      // Best effort.
    }
  }
  return spoke
}

/**
 * Reproduce una frase corta con la voz elegida.
 *
 * Prueba primero el motor activo y cae al resto de motores disponibles, de
 * forma que el botón siempre dé audio si alguno funciona. La señal de éxito es
 * `onstart` (el audio ya se oye), no `onend`.
 */
export async function previewVoice(text: string, voiceName?: string): Promise<boolean> {
  await stopTts()

  const engine = getSpeechEngine()

  if (engine === 'google') {
    if (await playOnlinePreview(text)) return true
    if (isNativePlatform()) return speakNative(text).catch(() => false)
    return playWebPreview(text, voiceName)
  }

  // Una muestra nunca fuerza la descarga de un modelo pesado: Piper y Kokoro
  // solo se usan si ya están cargados.
  if (
    engine === 'piper' &&
    getPiperStatus().state === 'ready' &&
    (await speakWithPiper(text).catch(() => false))
  ) {
    return true
  }
  if (engine === 'kokoro' && isKokoroReady() && (await speakWithKokoro(text).catch(() => false))) {
    return true
  }

  // En el APK la voz que se usa de verdad es la nativa.
  if (isNativePlatform()) {
    if (await speakNative(text).catch(() => false)) return true
    return playOnlinePreview(text)
  }

  // Web: voz del dispositivo (o la elegida) y, si no arranca, voz online.
  if (await playWebPreview(text, voiceName)) return true
  return playOnlinePreview(text)
}
