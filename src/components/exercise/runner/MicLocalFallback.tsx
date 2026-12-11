import { Mic } from 'lucide-preact'
import { useEffect, useState } from 'preact/hooks'
import {
  getLocalAsrStatus,
  isBraveBrowser,
  localAsrSupported,
  subscribeLocalAsrStatus,
} from '../../../lib/speech'

interface Props {
  error?: string | null
  onRetry: () => void
}

/**
 * Offers the on-device Whisper fallback when the browser's speech service is
 * missing (Brave) or failed. Hidden when the local engine cannot run here.
 */
export default function MicLocalFallback({ error, onRetry }: Props) {
  const [status, setStatus] = useState(getLocalAsrStatus())
  useEffect(() => subscribeLocalAsrStatus(setStatus), [])

  if (!localAsrSupported()) return null
  const serviceIssue = !error || /servicio|red|no se pudo|no disponible|brave|network/i.test(error)
  if (!serviceIssue) return null

  return (
    <div class="space-y-1">
      {isBraveBrowser() && !error && (
        <p class="text-[11px] leading-relaxed text-base-content/45">
          Brave no incluye el servicio de voz del navegador. Si falla, transcribe en local.
        </p>
      )}
      {status.state === 'loading' && (
        <p class="text-[11px] text-accent/80" aria-live="polite">
          Voz local: {status.progress}% · {status.message}
        </p>
      )}
      {status.state === 'error' && (
        <p class="text-[11px] text-error/80" role="status">
          {status.message}
        </p>
      )}
      <button
        type="button"
        onClick={onRetry}
        disabled={status.state === 'loading'}
        class="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent/12 px-2.5 text-[11px] font-medium text-accent transition hover:bg-accent/20 disabled:opacity-50"
      >
        <Mic class="h-3 w-3" aria-hidden="true" />
        Transcribir en local{status.state === 'ready' ? '' : ' (una vez)'}
      </button>
    </div>
  )
}
