import { Check, Download, Loader2, Mic, X } from 'lucide-preact'
import { useEffect, useState } from 'preact/hooks'
import {
  getLocalAsrStatus,
  getMicrophonePermissionStatus,
  isBraveBrowser,
  isSpeechRecognitionSupported,
  loadLocalAsr,
  localAsrSupported,
  recognizeOnce,
  subscribeLocalAsrStatus,
} from '../../lib/speech'
import {
  getLocalAsrModel,
  getSttEngine,
  type LocalAsrModel,
  type SttEngine,
  setLocalAsrModel,
  setSttEngine,
} from '../../lib/speech/sttSettings'

function permissionLabel(value: string): string {
  if (value === 'granted') return 'Concedido'
  if (value === 'denied') return 'Denegado'
  if (value === 'prompt') return 'Se pedirá al usar'
  return 'Sin comprobar'
}

export default function MicSettings() {
  const [engine, setEngine] = useState<SttEngine>(getSttEngine)
  const [model, setModel] = useState<LocalAsrModel>(getLocalAsrModel)
  const [status, setStatus] = useState(getLocalAsrStatus())
  const [permission, setPermission] = useState('unknown')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<string | null>(null)

  useEffect(() => subscribeLocalAsrStatus(setStatus), [])

  useEffect(() => {
    let active = true
    void getMicrophonePermissionStatus().then((value) => {
      if (active) setPermission(value)
    })
    return () => {
      active = false
    }
  }, [])

  const localSupported = localAsrSupported()
  const webSupported = isSpeechRecognitionSupported()
  const brave = isBraveBrowser()

  const rows: { label: string; ok: boolean | null; detail: string }[] = [
    {
      label: 'Micrófono',
      ok: permission === 'granted' ? true : permission === 'denied' ? false : null,
      detail: permissionLabel(permission),
    },
    {
      label: 'Reconocimiento del navegador',
      ok: webSupported,
      detail: brave
        ? 'Brave no incluye el servicio de voz'
        : webSupported
          ? 'Disponible'
          : 'No disponible',
    },
    {
      label: 'Motor local',
      ok: localSupported,
      detail: !localSupported
        ? 'No soportado'
        : status.state === 'ready'
          ? 'Modelo listo'
          : status.state === 'loading'
            ? `Descargando ${status.progress}%`
            : status.state === 'error'
              ? 'Error al cargar'
              : 'Descarga única',
    },
  ]

  async function testMic() {
    setTesting(true)
    setTestResult(null)
    try {
      const result = await recognizeOnce('en-US', 8_000, undefined, { engine })
      setTestResult(
        result.transcript
          ? `Detectado: “${result.transcript}”`
          : (result.error ?? 'No se detectó voz.'),
      )
    } finally {
      setTesting(false)
    }
  }

  return (
    <div class="space-y-3">
      <div>
        <h3 class="flex items-center gap-2 text-sm font-medium">
          <Mic class="h-4 w-4 shrink-0 text-base-content/50" />
          Reconocimiento de voz
        </h3>
        <p class="mt-1 text-[11px] leading-relaxed text-base-content/50">
          Elige el motor y comprueba que el micrófono funciona en este dispositivo.
        </p>
      </div>

      <div class="divide-y divide-base-content/[0.06] overflow-hidden rounded-xl bg-base-100/45">
        <div class="flex items-center justify-between gap-3 px-3.5 py-3">
          <span class="text-[12px] font-medium">Motor</span>
          <div class="flex gap-0.5 rounded-lg bg-base-200 p-0.5">
            {(['system', 'local'] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={engine === value}
                disabled={value === 'local' && !localSupported}
                onClick={() => {
                  setSttEngine(value)
                  setEngine(value)
                }}
                class={`h-8 cursor-pointer rounded-md px-2.5 text-[10.5px] font-medium transition disabled:cursor-not-allowed disabled:opacity-30 ${
                  engine === value
                    ? 'bg-base-100 text-base-content'
                    : 'text-base-content/45 hover:text-base-content/70'
                }`}
              >
                {value === 'system' ? 'Sistema' : 'Local'}
              </button>
            ))}
          </div>
        </div>

        {engine === 'local' && (
          <div class="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3">
            <span class="text-[12px] font-medium">Modelo</span>
            <div class="flex items-center gap-1.5">
              {(['tiny', 'base'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={model === value}
                  onClick={() => {
                    setLocalAsrModel(value)
                    setModel(value)
                  }}
                  class={`h-8 cursor-pointer rounded-md px-2.5 text-[10.5px] font-medium transition ${
                    model === value
                      ? 'bg-base-content text-base-100'
                      : 'bg-base-200 text-base-content/50 hover:text-base-content'
                  }`}
                >
                  {value === 'tiny' ? 'Rápido' : 'Preciso'}
                </button>
              ))}
              <button
                type="button"
                onClick={() => void loadLocalAsr()}
                disabled={status.state === 'loading'}
                class="flex h-8 cursor-pointer items-center gap-1 rounded-md bg-accent/12 px-2.5 text-[10.5px] font-medium text-accent transition hover:bg-accent/20 disabled:opacity-50"
              >
                {status.state === 'loading' ? (
                  <Loader2 class="h-3 w-3 animate-spin" />
                ) : (
                  <Download class="h-3 w-3" />
                )}
                {status.state === 'ready' ? 'Recargar' : 'Preparar'}
              </button>
            </div>
          </div>
        )}

        {rows.map((row) => (
          <div key={row.label} class="flex items-center gap-2 px-3.5 py-2.5 text-[11px]">
            <span
              class={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                row.ok === true
                  ? 'bg-accent/12 text-accent'
                  : row.ok === false
                    ? 'bg-error/12 text-error'
                    : 'bg-warning/12 text-warning'
              }`}
              aria-hidden="true"
            >
              {row.ok === true ? (
                <Check class="h-3 w-3" />
              ) : row.ok === false ? (
                <X class="h-3 w-3" />
              ) : (
                <span class="h-1.5 w-1.5 rounded-full bg-current" />
              )}
            </span>
            <span class="font-medium text-base-content/65">{row.label}</span>
            <span class="ml-auto truncate text-[10px] text-base-content/35">{row.detail}</span>
          </div>
        ))}
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void testMic()}
          disabled={testing}
          class="btn btn-sm h-9 gap-1.5 rounded-lg bg-base-100 px-3 text-[11px]"
        >
          {testing ? <Loader2 class="h-3.5 w-3.5 animate-spin" /> : <Mic class="h-3.5 w-3.5" />}
          Probar micrófono
        </button>
        {testResult && (
          <p class="min-w-0 flex-1 truncate text-[11px] text-base-content/50" role="status">
            {testResult}
          </p>
        )}
      </div>

      {brave && (
        <p class="rounded-lg bg-warning/[0.07] px-3 py-2 text-[10.5px] leading-relaxed text-base-content/50">
          Brave no incluye el servicio de voz del navegador: elige el motor{' '}
          <span class="font-medium text-base-content/70">Local</span> para transcribir en el
          dispositivo.
        </p>
      )}
    </div>
  )
}
