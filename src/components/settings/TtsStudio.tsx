import { Check, Download, Loader2, Pause, Sparkles, Volume2 } from 'lucide-preact'
import { useEffect, useState } from 'preact/hooks'
import { useKokoroStatus } from '../../hooks/useKokoroStatus'
import { useUiStage } from '../../hooks/useUiStage'
import { tAction } from '../../lib/i18n'
import { progressStore } from '../../lib/progress'
import {
  getPiperStatus,
  getWebVoices,
  isNativePlatform,
  kokoroIsCached,
  loadKokoro,
  loadPiper,
  maybeWarmKokoroInBackground,
  previewVoice,
  stopSpeech,
  stopTts,
  subscribePiperStatus,
  warmSpeechEngine,
} from '../../lib/speech'
import { emitToast } from '../../lib/toast'
import { useProgress } from '../../lib/useProgress'

const PREVIEW_TEXT = 'The build is green. Let us review the pull request before we deploy.'
const RATES = [0.75, 1, 1.25, 1.5]
const PITCH_MIN = 0.7
const PITCH_MAX = 1.4

const ENGINE_OPTIONS = [
  { value: 'system', label: 'Sistema', desc: 'Voz del dispositivo' },
  { value: 'google', label: 'Online', desc: 'Instantánea, sin descargas' },
  { value: 'kokoro', label: 'HQ Kokoro', desc: 'Neural local' },
  { value: 'piper', label: 'Piper', desc: 'Natural y rápida' },
] as const

type EngineValue = (typeof ENGINE_OPTIONS)[number]['value']

function isOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine !== false
}

/** Piper's bundle is 45 MB: never fetch it on native or with Data Saver on. */
function canPrefetchPiperBundle(): boolean {
  if (isNativePlatform() || typeof navigator === 'undefined') return false
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  return !connection?.saveData
}

export default function TtsStudio() {
  const state = useProgress()
  const stage = useUiStage()
  const kokoro = useKokoroStatus()
  const [voices, setVoices] = useState<string[]>([])
  const [previewing, setPreviewing] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [piperStatus, setPiperStatus] = useState(getPiperStatus())
  const [pitchDraft, setPitchDraft] = useState(state.settings.ttsPitch ?? 1)
  const selected = state.settings.ttsVoiceName ?? ''
  const pitch = state.settings.ttsPitch ?? 1
  const rate = state.settings.ttsRate ?? 1
  const enabled = state.settings.ttsEnabled !== false
  const engine: EngineValue = (state.settings.ttsEngine ?? 'system') as EngineValue
  const accent = state.settings.speechLanguage ?? 'en-US'
  const native = isNativePlatform()

  useEffect(() => {
    let active = true
    void getWebVoices(2000).then((list) => {
      if (!active) return
      const english = list
        .filter((voice) => voice.lang.toLowerCase().startsWith('en'))
        .map((voice) => voice.name)
      setVoices([...new Set(english)].sort())
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => subscribePiperStatus(setPiperStatus), [])

  useEffect(() => {
    setPitchDraft(pitch)
  }, [pitch])

  function setRate(value: number) {
    progressStore.setSettings({ ttsRate: value })
    warmSpeechEngine()
  }

  function setAccent(value: 'en-US' | 'en-GB') {
    progressStore.setSettings({ speechLanguage: value })
    warmSpeechEngine()
  }

  function toggleEnabled() {
    if (enabled) stopSpeech()
    progressStore.setSettings({ ttsEnabled: !enabled })
  }

  function selectEngine(value: EngineValue) {
    progressStore.setSettings({ ttsEngine: value })
    if (value === 'kokoro') {
      if (kokoro.state === 'idle' || kokoro.state === 'error') void loadKokoro().catch(() => {})
      else maybeWarmKokoroInBackground()
    }
    if (value === 'piper' && piperStatus.state === 'idle' && canPrefetchPiperBundle()) {
      void loadPiper().catch(() => {})
    }
    warmSpeechEngine()
  }

  async function preview(name = selected) {
    setPreviewing(true)
    try {
      const played = await previewVoice(PREVIEW_TEXT, name || undefined)
      if (!played) {
        emitToast('No se pudo reproducir la muestra. Prueba otro motor en «Motor de voz».', 'error')
      }
    } catch {
      emitToast('No se pudo reproducir la muestra de voz.', 'error')
    } finally {
      setPreviewing(false)
    }
  }

  function selectEasyMode() {
    progressStore.setSettings({
      ttsEngine: 'system',
      ttsRate: 1,
      ttsPitch: 1,
      ttsVoiceName: '',
      ttsEnabled: true,
    })
    void preview('')
  }

  function engineStatusLabel(value: EngineValue): string {
    if (value === 'system') return native ? 'Voz nativa' : 'Voz del navegador'
    if (value === 'google') return isOnline() ? 'Requiere internet' : 'Sin conexión'
    if (value === 'kokoro') {
      if (kokoro.state === 'ready') return 'Lista'
      if (kokoro.state === 'loading') return `Preparando ${kokoro.progress}%`
      if (kokoro.state === 'error') return 'Error'
      return kokoroIsCached() ? 'En caché' : 'Descarga única'
    }
    if (piperStatus.state === 'ready') return 'Lista'
    if (piperStatus.state === 'loading') return 'Cargando'
    if (piperStatus.state === 'error') return 'Error'
    return 'Descarga única'
  }

  const engineLabel = ENGINE_OPTIONS.find((option) => option.value === engine)?.label ?? 'Sistema'

  return (
    <div class="rounded-2xl bg-base-100/45 p-4">
      <div class="flex items-center justify-between gap-3">
        <div class="flex min-w-0 items-center gap-2">
          <Volume2 class="h-4 w-4 shrink-0 text-base-content/50" />
          <h3 class="truncate text-sm font-medium">{tAction(stage, 'pronunciation')}</h3>
        </div>
        <span
          class={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium ${
            enabled ? 'bg-success/12 text-success' : 'bg-base-200 text-base-content/50'
          }`}
        >
          {enabled ? 'Activa' : 'Silenciada'}
        </span>
      </div>

      <div class="mt-3 flex items-center justify-between gap-3 rounded-xl bg-base-100/50 p-3.5">
        <div class="min-w-0">
          <p class="text-xs font-medium">{tAction(stage, 'voiceEverywhere')}</p>
          <p class="mt-1 text-[11px] leading-relaxed text-base-content/60">
            {tAction(stage, 'voiceEverywhereHint')}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={tAction(stage, 'toggleVoice')}
          onClick={toggleEnabled}
          class={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition ${enabled ? 'bg-accent' : 'bg-base-300'}`}
        >
          <span
            class={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${enabled ? 'left-[22px]' : 'left-0.5'}`}
          />
        </button>
      </div>

      <div class="mt-3 space-y-4 rounded-xl bg-base-100/50 p-3.5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="flex items-center gap-1.5 text-xs font-medium text-base-content/80">
              <Sparkles class="h-3.5 w-3.5 shrink-0 text-accent" /> {tAction(stage, 'ttsEasyMode')}
            </p>
            <p class="mt-0.5 text-[11px] leading-relaxed text-base-content/50">
              {tAction(stage, 'ttsEasyHint')}
            </p>
          </div>
          <button
            type="button"
            onClick={selectEasyMode}
            aria-label={tAction(stage, 'ttsEasyMode')}
            class="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-accent/12 px-3.5 text-[11px] font-medium text-accent transition hover:bg-accent/20"
          >
            <Check class="h-3.5 w-3.5" /> Activar
          </button>
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          <fieldset class="min-w-0">
            <legend class="text-[11px] font-medium text-base-content/55">
              {tAction(stage, 'speed')}
            </legend>
            <div class="mt-1.5 flex flex-wrap gap-1.5">
              {RATES.map((value) => {
                const active = Math.abs(rate - value) < 0.01
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRate(value)}
                    class={`cursor-pointer rounded-full px-2.5 py-1.5 font-mono text-[10px] transition ${
                      active
                        ? 'bg-base-content text-base-100'
                        : 'bg-base-100/70 text-base-content/50 hover:text-base-content'
                    }`}
                  >
                    {value}×
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset class="min-w-0">
            <legend class="text-[11px] font-medium text-base-content/55">
              {tAction(stage, 'accent')}
            </legend>
            <div class="mt-1.5 flex flex-wrap gap-1.5">
              {(
                [
                  { value: 'en-US', label: 'Americano' },
                  { value: 'en-GB', label: 'Británico' },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={accent === option.value}
                  onClick={() => setAccent(option.value)}
                  class={`cursor-pointer rounded-full px-2.5 py-1.5 text-[10px] font-medium transition ${
                    accent === option.value
                      ? 'bg-base-content text-base-100'
                      : 'bg-base-100/70 text-base-content/50 hover:text-base-content'
                  }`}
                >
                  {option.label}
                  <span class="ml-1 font-mono text-[9px] opacity-60">{option.value}</span>
                </button>
              ))}
            </div>
          </fieldset>

          {voices.length > 0 && (
            <label class="block min-w-0 space-y-1.5 sm:col-span-2">
              <span class="text-[11px] font-medium text-base-content/55">
                {tAction(stage, 'ttsVoice')}
              </span>
              <select
                value={selected}
                onChange={(event) => {
                  progressStore.setSettings({
                    ttsVoiceName: (event.target as HTMLSelectElement).value,
                  })
                }}
                class="w-full cursor-pointer rounded-xl bg-base-100/70 px-3 py-2 text-[12px] text-base-content outline-none ring-1 ring-base-content/10 focus:ring-accent/40"
              >
                <option value="">Automática (mejor voz en inglés)</option>
                {voices.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              {engine !== 'system' && (
                <span class="block text-[10px] leading-relaxed text-base-content/45">
                  Solo afecta a la voz del sistema; el resto de motores usa su propia voz.
                </span>
              )}
            </label>
          )}

          <label class="block min-w-0 space-y-1.5 sm:col-span-2">
            <span class="flex items-center justify-between gap-2 text-[11px] font-medium text-base-content/55">
              {tAction(stage, 'ttsPitch')}
              <span class="font-mono text-accent">{pitchDraft.toFixed(2)}×</span>
            </span>
            <input
              type="range"
              min={PITCH_MIN}
              max={PITCH_MAX}
              step="0.05"
              value={pitchDraft}
              onInput={(event) => {
                setPitchDraft(Number((event.target as HTMLInputElement).value))
              }}
              onChange={(event) => {
                const value = Number((event.target as HTMLInputElement).value)
                setPitchDraft(value)
                progressStore.setSettings({ ttsPitch: value })
              }}
              class="range range-sm w-full accent-accent"
            />
          </label>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void preview()}
            disabled={previewing || !enabled}
            aria-busy={previewing}
            class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3.5 text-[11px] font-medium text-accent-content transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {previewing ? (
              <Loader2 class="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Volume2 class="h-3.5 w-3.5" />
            )}
            {tAction(stage, 'ttsPreview')}
          </button>
          <button
            type="button"
            onClick={() => void stopTts()}
            class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-base-100 px-3.5 text-[11px] text-base-content/60 transition hover:text-base-content"
          >
            <Pause class="h-3.5 w-3.5" /> {tAction(stage, 'ttsStop')}
          </button>
          <span class="text-[10px] leading-relaxed text-base-content/45">
            {enabled ? tAction(stage, 'ttsVoiceHint') : 'La voz está silenciada en toda la app.'}
          </span>
        </div>
      </div>

      <div class="mt-3 rounded-xl bg-base-100/50 p-3.5">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <p class="text-xs font-medium">Motor de voz</p>
          <span class="rounded-full bg-base-200 px-2.5 py-1 font-mono text-[10px] text-base-content/55">
            {engineLabel}
          </span>
        </div>

        <div class="mt-2.5 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {ENGINE_OPTIONS.map((option) => {
            const active = engine === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => selectEngine(option.value)}
                class={`cursor-pointer rounded-xl p-3 text-left transition ${
                  active
                    ? 'bg-base-100 ring-1 ring-accent/30'
                    : 'bg-base-100/40 hover:bg-base-100/70'
                }`}
              >
                <span class="flex items-center justify-between gap-2 text-[11px] font-medium">
                  <span class="truncate">{option.label}</span>
                  <span
                    class={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                      active ? 'bg-accent text-accent-content' : 'bg-base-300'
                    }`}
                  >
                    {active && <Check class="h-2.5 w-2.5" />}
                  </span>
                </span>
                <span class="mt-1 block text-[10px] leading-snug text-base-content/45">
                  {option.desc}
                </span>
                <span class="mt-1.5 block font-mono text-[9px] text-base-content/40">
                  {engineStatusLabel(option.value)}
                </span>
              </button>
            )
          })}
        </div>

        {(engine === 'kokoro' || kokoro.state !== 'idle') && (
          <div class="mt-2.5 rounded-xl bg-base-100/60 p-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="min-w-0 flex-1 text-[11px] leading-relaxed text-base-content/60">
                {kokoro.message || 'Voz neuronal local; funciona offline una vez descargada.'}
              </p>
              {kokoro.state === 'loading' && (
                <span class="flex items-center gap-1.5 font-mono text-[10px] text-accent">
                  <Loader2 class="h-3 w-3 animate-spin" /> {kokoro.progress}%
                </span>
              )}
            </div>
            {kokoro.state === 'loading' && (
              <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-base-content/[0.08]">
                <div
                  class="h-full rounded-full bg-accent transition-all duration-300"
                  style={{ width: `${Math.max(2, kokoro.progress)}%` }}
                />
              </div>
            )}
            {kokoro.state === 'error' && kokoro.error && (
              <p class="mt-1.5 text-[10px] leading-relaxed text-error/80">{kokoro.error}</p>
            )}
            {(kokoro.state === 'idle' || kokoro.state === 'error') && (
              <button
                type="button"
                onClick={() => void loadKokoro().catch(() => {})}
                class="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-base-content px-3 py-1.5 text-[10px] font-medium text-base-100"
              >
                <Download class="h-3 w-3" />
                {kokoro.state === 'error'
                  ? 'Reintentar'
                  : kokoroIsCached()
                    ? 'Cargar desde caché'
                    : 'Descargar voz HQ'}
              </button>
            )}
          </div>
        )}

        {(engine === 'piper' || piperStatus.state !== 'idle') && (
          <div class="mt-2.5 rounded-xl bg-base-100/60 p-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="min-w-0 flex-1 text-[11px] leading-relaxed text-base-content/60">
                {piperStatus.message || tAction(stage, 'piperHint')}
              </p>
              {piperStatus.state === 'loading' && (
                <span class="flex items-center gap-1.5 font-mono text-[10px] text-accent">
                  <Loader2 class="h-3 w-3 animate-spin" /> {tAction(stage, 'loading')}
                </span>
              )}
            </div>
            {piperStatus.state === 'error' && (
              <button
                type="button"
                onClick={() => void loadPiper().catch(() => {})}
                class="mt-2 cursor-pointer rounded-full bg-base-content px-3 py-1.5 text-[10px] font-medium text-base-100"
              >
                {tAction(stage, 'retry')}
              </button>
            )}
          </div>
        )}

        {engine === 'google' && !isOnline() && (
          <p class="mt-2.5 rounded-xl bg-warning/10 px-3 py-2 text-[11px] leading-relaxed text-warning">
            Sin conexión, la voz online no está disponible. Se usará la voz del dispositivo.
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => setShowAdvanced((value) => !value)}
        aria-expanded={showAdvanced}
        class="mt-3 cursor-pointer text-[11px] text-base-content/45 transition hover:text-accent"
      >
        {showAdvanced ? '−' : '+'} {tAction(stage, 'advancedVoice')}
      </button>

      {showAdvanced && (
        <div class="mt-2 space-y-1.5 rounded-xl bg-base-100/50 p-3 text-[11px] leading-relaxed text-base-content/55">
          <p>
            <span class="text-base-content/40">Plataforma:</span>{' '}
            {native ? 'App Android (voz nativa)' : 'Navegador web'}
          </p>
          <p>
            <span class="text-base-content/40">Voces del navegador:</span>{' '}
            {voices.length > 0 ? `${voices.length} en inglés` : 'ninguna detectada'}
          </p>
          <p>
            <span class="text-base-content/40">Motor activo:</span> {engineLabel} ·{' '}
            {engineStatusLabel(engine)}
          </p>
          {piperStatus.state !== 'idle' && piperStatus.message && (
            <p>
              <span class="text-base-content/40">Piper:</span> {piperStatus.message}
            </p>
          )}
          <p class="text-base-content/40">
            La voz se usa en ejercicios, diálogos, transcripciones y en la muestra.
          </p>
        </div>
      )}
    </div>
  )
}
