// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  emitToast: vi.fn(),
  primeWebVoices: vi.fn(),
  warmNativeVoices: vi.fn(),
  hasUsableWebVoice: vi.fn(() => false),
  preferredWebVoiceIsRemote: vi.fn(() => false),
  noteSpeechCancel: vi.fn(),
  speakNative: vi.fn(),
  speakWeb: vi.fn(),
  stopNativeSpeech: vi.fn(),
  getWebVoices: vi.fn(),
  prefetchGooglePhrase: vi.fn(),
  getGooglePhraseStatus: vi.fn(() => ({ ready: 0, total: 0 })),
  isGooglePhraseReady: vi.fn(() => false),
  speakWithGoogle: vi.fn(),
  stopGooglePlayback: vi.fn(),
  canAutoLoadKokoroInBackground: vi.fn(() => true),
  getKokoroDiagnostics: vi.fn(() => ({})),
  getKokoroPhraseStatus: vi.fn(() => ({ ready: 0, total: 0 })),
  getKokoroStatus: vi.fn(() => ({ state: 'idle' })),
  isKokoroLoading: vi.fn(() => false),
  isKokoroReady: vi.fn(() => false),
  kokoroIsCached: vi.fn(() => false),
  loadKokoro: vi.fn().mockResolvedValue(true),
  markKokoroAutoInitStarted: vi.fn(),
  maybeWarmKokoroInBackground: vi.fn(),
  prepareKokoroPhrase: vi.fn(),
  prewarmKokoroPhrases: vi.fn(),
  speakWithKokoro: vi.fn(),
  stopKokoroPlayback: vi.fn(),
  subscribeKokoroPhraseStatus: vi.fn(() => () => {}),
  subscribeKokoroStatus: vi.fn(() => () => {}),
  bumpPhraseStatus: vi.fn(),
  subscribePhraseStatus: vi.fn(() => () => {}),
  getPiperPhraseStatus: vi.fn(() => ({ ready: 0, total: 0 })),
  getPiperStatus: vi.fn(() => ({ state: 'idle' })),
  loadPiper: vi.fn().mockResolvedValue(true),
  PIPER_VOICE: 'en_US-libritts_r-medium',
  prefetchPiperPhrase: vi.fn(),
  speakWithPiper: vi.fn(),
  stopPiperPlayback: vi.fn(),
  subscribePiperStatus: vi.fn(() => () => {}),
  getSpeechEngine: vi.fn(() => 'google'),
  isNativePlatform: vi.fn(() => false),
  isSpeechEnabled: vi.fn(() => true),
  normalizeSpeechText: vi.fn((value: string) => value),
  getSpeechLanguage: vi.fn(() => 'en-US'),
  getSpeechRate: vi.fn(() => 1),
  clearAllSpeakStates: vi.fn(),
  setSpeaking: vi.fn(),
  setSpeakLoading: vi.fn(),
  previewVoice: vi.fn(),
  stopTts: vi.fn(),
  speechMatchScore: vi.fn(() => 1),
  ensureMicrophonePermission: vi.fn(),
  getMicrophonePermissionStatus: vi.fn(),
  isSpeechRecognitionSupported: vi.fn(),
  recognizeOnce: vi.fn(),
  releaseMicStream: vi.fn(),
  startMicLevelMeter: vi.fn(),
  stopSpeechRecognition: vi.fn(),
}))

vi.mock('../toast', () => ({ emitToast: mocks.emitToast }))
vi.mock('./browser', () => ({
  noteSpeechCancel: mocks.noteSpeechCancel,
  primeWebVoices: mocks.primeWebVoices,
  speakNative: mocks.speakNative,
  speakWeb: mocks.speakWeb,
  stopNativeSpeech: mocks.stopNativeSpeech,
  warmNativeVoices: mocks.warmNativeVoices,
  hasUsableWebVoice: mocks.hasUsableWebVoice,
  preferredWebVoiceIsRemote: mocks.preferredWebVoiceIsRemote,
  getWebVoices: mocks.getWebVoices,
}))
vi.mock('./google', () => ({
  getGooglePhraseStatus: mocks.getGooglePhraseStatus,
  isGooglePhraseReady: mocks.isGooglePhraseReady,
  prefetchGooglePhrase: mocks.prefetchGooglePhrase,
  speakWithGoogle: mocks.speakWithGoogle,
  stopGooglePlayback: mocks.stopGooglePlayback,
}))
vi.mock('./kokoro', () => ({
  canAutoLoadKokoroInBackground: mocks.canAutoLoadKokoroInBackground,
  getKokoroDiagnostics: mocks.getKokoroDiagnostics,
  getKokoroPhraseStatus: mocks.getKokoroPhraseStatus,
  getKokoroStatus: mocks.getKokoroStatus,
  isKokoroLoading: mocks.isKokoroLoading,
  isKokoroReady: mocks.isKokoroReady,
  kokoroIsCached: mocks.kokoroIsCached,
  loadKokoro: mocks.loadKokoro,
  markKokoroAutoInitStarted: mocks.markKokoroAutoInitStarted,
  maybeWarmKokoroInBackground: mocks.maybeWarmKokoroInBackground,
  prepareKokoroPhrase: mocks.prepareKokoroPhrase,
  prewarmKokoroPhrases: mocks.prewarmKokoroPhrases,
  speakWithKokoro: mocks.speakWithKokoro,
  stopKokoroPlayback: mocks.stopKokoroPlayback,
  subscribeKokoroPhraseStatus: mocks.subscribeKokoroPhraseStatus,
  subscribeKokoroStatus: mocks.subscribeKokoroStatus,
}))
vi.mock('./phraseStatus', () => ({
  bumpPhraseStatus: mocks.bumpPhraseStatus,
  subscribePhraseStatus: mocks.subscribePhraseStatus,
}))
vi.mock('./piper', () => ({
  getPiperPhraseStatus: mocks.getPiperPhraseStatus,
  getPiperStatus: mocks.getPiperStatus,
  loadPiper: mocks.loadPiper,
  PIPER_VOICE: mocks.PIPER_VOICE,
  prefetchPiperPhrase: mocks.prefetchPiperPhrase,
  speakWithPiper: mocks.speakWithPiper,
  stopPiperPlayback: mocks.stopPiperPlayback,
  subscribePiperStatus: mocks.subscribePiperStatus,
}))
vi.mock('./platform', () => ({
  getSpeechEngine: mocks.getSpeechEngine,
  isNativePlatform: mocks.isNativePlatform,
  isSpeechEnabled: mocks.isSpeechEnabled,
  normalizeSpeechText: mocks.normalizeSpeechText,
  getSpeechLanguage: mocks.getSpeechLanguage,
  getSpeechRate: mocks.getSpeechRate,
}))
vi.mock('./ui', () => ({
  clearAllSpeakStates: mocks.clearAllSpeakStates,
  setSpeaking: mocks.setSpeaking,
  setSpeakLoading: mocks.setSpeakLoading,
}))
vi.mock('./preview', () => ({
  previewVoice: mocks.previewVoice,
  stopTts: mocks.stopTts,
}))
vi.mock('./match', () => ({ speechMatchScore: mocks.speechMatchScore }))
vi.mock('./recognition', () => ({
  ensureMicrophonePermission: mocks.ensureMicrophonePermission,
  getMicrophonePermissionStatus: mocks.getMicrophonePermissionStatus,
  isSpeechRecognitionSupported: mocks.isSpeechRecognitionSupported,
  recognizeOnce: mocks.recognizeOnce,
  releaseMicStream: mocks.releaseMicStream,
  startMicLevelMeter: mocks.startMicLevelMeter,
  stopSpeechRecognition: mocks.stopSpeechRecognition,
}))

import {
  getSpeechPhraseStatus,
  primeSpeechPhrase,
  speak,
  warmSessionPhrases,
  warmSpeechEngine,
  warmSpeechPhrases,
} from './index'

const texts = Array.from({ length: 30 }, (_, i) => `Phrase ${i}`)

describe('warmSessionPhrases', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getSpeechEngine.mockReturnValue('google')
    mocks.isNativePlatform.mockReturnValue(false)
    mocks.isSpeechEnabled.mockReturnValue(true)
    mocks.kokoroIsCached.mockReturnValue(false)
    mocks.hasUsableWebVoice.mockReturnValue(false)
    mocks.preferredWebVoiceIsRemote.mockReturnValue(false)
    Object.defineProperty(window, 'speechSynthesis', { value: {}, configurable: true })
  })

  it('prefetches every session phrase for Google and prioritizes the first lines', () => {
    warmSessionPhrases(texts)
    expect(mocks.prefetchGooglePhrase).toHaveBeenCalledTimes(30)
    expect(mocks.prefetchGooglePhrase).toHaveBeenCalledWith('Phrase 0', true)
    expect(mocks.prefetchGooglePhrase).toHaveBeenCalledWith('Phrase 2', true)
    expect(mocks.prefetchGooglePhrase).toHaveBeenCalledWith('Phrase 29')
    expect(mocks.bumpPhraseStatus).toHaveBeenCalled()
  })

  it('loads Piper for the active engine and pre-generates its phrases', () => {
    mocks.getSpeechEngine.mockReturnValue('piper')
    warmSessionPhrases(texts)
    expect(mocks.loadPiper).toHaveBeenCalledTimes(1)
    expect(mocks.prefetchPiperPhrase).toHaveBeenCalledTimes(24)
  })

  it('never forces an uncached Kokoro download on native', () => {
    mocks.getSpeechEngine.mockReturnValue('kokoro')
    mocks.isNativePlatform.mockReturnValue(true)
    warmSessionPhrases(texts)
    expect(mocks.loadKokoro).not.toHaveBeenCalled()
    expect(mocks.prepareKokoroPhrase).not.toHaveBeenCalled()
    expect(mocks.prewarmKokoroPhrases).toHaveBeenCalled()
  })

  it('loads Kokoro when it is cached on native and primes the first lines', () => {
    mocks.getSpeechEngine.mockReturnValue('kokoro')
    mocks.isNativePlatform.mockReturnValue(true)
    mocks.kokoroIsCached.mockReturnValue(true)
    warmSessionPhrases(texts)
    expect(mocks.loadKokoro).toHaveBeenCalledTimes(1)
    expect(mocks.prepareKokoroPhrase).toHaveBeenCalledTimes(3)
    expect(mocks.prewarmKokoroPhrases).toHaveBeenCalledWith(texts.slice(3, 24))
  })

  it('resolves device voices for the system engine', () => {
    mocks.getSpeechEngine.mockReturnValue('system')
    warmSessionPhrases(texts.slice(0, 2))
    expect(mocks.primeWebVoices).toHaveBeenCalled()
    expect(mocks.warmNativeVoices).toHaveBeenCalled()
  })

  it('does nothing when TTS is disabled', () => {
    mocks.isSpeechEnabled.mockReturnValue(false)
    warmSessionPhrases(texts)
    expect(mocks.prefetchGooglePhrase).not.toHaveBeenCalled()
    expect(mocks.loadKokoro).not.toHaveBeenCalled()
  })

  it('prefetches Google audio for the system engine when the browser has no host voice', () => {
    mocks.getSpeechEngine.mockReturnValue('system')
    warmSessionPhrases(texts.slice(0, 10))
    expect(mocks.primeWebVoices).toHaveBeenCalled()
    expect(mocks.prefetchGooglePhrase).toHaveBeenCalledTimes(10)
    expect(mocks.prefetchGooglePhrase).toHaveBeenCalledWith('Phrase 0', true)
    expect(mocks.prefetchGooglePhrase).toHaveBeenCalledWith('Phrase 9')
  })

  it('does not prefetch Google when a host voice is available for the system engine', () => {
    mocks.getSpeechEngine.mockReturnValue('system')
    mocks.hasUsableWebVoice.mockReturnValue(true)
    warmSessionPhrases(texts.slice(0, 10))
    expect(mocks.prefetchGooglePhrase).not.toHaveBeenCalled()
  })

  it('prefetches Google audio when the host voice is network-backed', () => {
    mocks.getSpeechEngine.mockReturnValue('system')
    mocks.hasUsableWebVoice.mockReturnValue(true)
    mocks.preferredWebVoiceIsRemote.mockReturnValue(true)
    warmSessionPhrases(texts.slice(0, 3))
    expect(mocks.prefetchGooglePhrase).toHaveBeenCalledTimes(3)
  })

  it('never prefetches Google audio on native for the system engine', () => {
    mocks.getSpeechEngine.mockReturnValue('system')
    mocks.isNativePlatform.mockReturnValue(true)
    warmSessionPhrases(texts.slice(0, 10))
    expect(mocks.prefetchGooglePhrase).not.toHaveBeenCalled()
    expect(mocks.warmNativeVoices).toHaveBeenCalled()
  })
})

describe('Google fallback warming for the system engine', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getSpeechEngine.mockReturnValue('system')
    mocks.isNativePlatform.mockReturnValue(false)
    mocks.isSpeechEnabled.mockReturnValue(true)
    mocks.hasUsableWebVoice.mockReturnValue(false)
    Object.defineProperty(window, 'speechSynthesis', { value: {}, configurable: true })
  })

  it('primes a single phrase for the online fallback with priority', () => {
    primeSpeechPhrase('Hola')
    expect(mocks.prefetchGooglePhrase).toHaveBeenCalledWith('Hola', true)
  })

  it('warms on-screen phrases with high priority', () => {
    warmSpeechPhrases(['One', 'Two'])
    expect(mocks.prefetchGooglePhrase).toHaveBeenCalledWith('One', true)
    expect(mocks.prefetchGooglePhrase).toHaveBeenCalledWith('Two', true)
  })

  it('reports Google readiness instead of a false "ready"', () => {
    expect(getSpeechPhraseStatus(['One'])).toEqual({ ready: 0, total: 0 })
    expect(mocks.getGooglePhraseStatus).toHaveBeenCalledWith(['One'])
  })
})

describe('warmSpeechEngine', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getSpeechEngine.mockReturnValue('system')
    mocks.isNativePlatform.mockReturnValue(false)
    mocks.isSpeechEnabled.mockReturnValue(true)
    mocks.hasUsableWebVoice.mockReturnValue(true)
    Object.defineProperty(window, 'speechSynthesis', { value: {}, configurable: true })
  })

  it('resolves the device voice for the default system engine', () => {
    warmSpeechEngine()
    expect(mocks.primeWebVoices).toHaveBeenCalled()
    expect(mocks.warmNativeVoices).toHaveBeenCalled()
    expect(mocks.loadKokoro).not.toHaveBeenCalled()
    expect(mocks.loadPiper).not.toHaveBeenCalled()
  })

  it('loads Piper on user intent when it is the selected engine', () => {
    mocks.getSpeechEngine.mockReturnValue('piper')
    warmSpeechEngine()
    expect(mocks.loadPiper).toHaveBeenCalledTimes(1)
  })

  it('does not load heavy models on native', () => {
    mocks.getSpeechEngine.mockReturnValue('piper')
    mocks.isNativePlatform.mockReturnValue(true)
    warmSpeechEngine()
    expect(mocks.loadPiper).not.toHaveBeenCalled()
  })
})

describe('speak routing', () => {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getSpeechEngine.mockReturnValue('system')
    mocks.isNativePlatform.mockReturnValue(false)
    mocks.isSpeechEnabled.mockReturnValue(true)
    mocks.hasUsableWebVoice.mockReturnValue(true)
    mocks.isGooglePhraseReady.mockReturnValue(false)
    mocks.speakWithGoogle.mockResolvedValue(true)
    mocks.speakWeb.mockResolvedValue(true)
    Object.defineProperty(window, 'speechSynthesis', { value: {}, configurable: true })
  })

  it('plays already-downloaded online audio before starting a host voice', async () => {
    mocks.isGooglePhraseReady.mockReturnValue(true)
    speak('Ready line')
    await settle()
    expect(mocks.speakWithGoogle).toHaveBeenCalled()
    expect(mocks.speakWeb).not.toHaveBeenCalled()
  })

  it('uses the host voice first when the online audio is not buffered', async () => {
    speak('Cold line')
    await settle()
    expect(mocks.speakWeb).toHaveBeenCalled()
  })
})
