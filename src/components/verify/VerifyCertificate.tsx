import { Check, Copy, ExternalLink, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-preact'
import { useEffect, useState } from 'preact/hooks'
import { CERTIFICATE_LEVELS } from '../../lib/certificateLevels'
import {
  type CertificateRecord,
  certificateShareUrl,
  displayCertificateLevel,
  verifyCertificate,
} from '../../lib/certificates'
import { progressStore } from '../../lib/progress'
import { route } from '../../lib/routes'
import { isSupabaseConfigured } from '../../lib/supabase'
import { emitToast } from '../../lib/toast'

interface LocalCertificate {
  id: string
  name: string
  level: string
  issuedAt: string
  completionDate: string
  status?: string
}

type State =
  | { status: 'idle' }
  | { status: 'loading'; code: string }
  | { status: 'valid'; cert: CertificateRecord }
  | { status: 'local'; cert: LocalCertificate; reason: string }
  | { status: 'invalid'; message: string; retryable: boolean; code: string }

function getIdFromUrl(): string {
  try {
    const p = new URLSearchParams(window.location.search)
    return (p.get('id') || '').trim()
  } catch {
    return ''
  }
}

/** Certificates earned (and stored) on this device, for when the registry is unreachable. */
function getLocalCertificates(): LocalCertificate[] {
  try {
    const state = progressStore.getState()
    return CERTIFICATE_LEVELS.flatMap((info) => {
      const cert = state.certificates?.[info.level]
      if (!cert?.id) return []
      return [
        {
          id: cert.id.toUpperCase(),
          name: cert.name,
          level: cert.level ?? info.level,
          issuedAt: cert.issuedAt,
          completionDate: cert.completionDate,
          status: cert.status,
        },
      ]
    })
  } catch {
    return []
  }
}

function localReason(error: string): string {
  if (error === 'network') {
    return 'El registro público no respondió, pero este certificado existe en este dispositivo.'
  }
  if (error === 'not_configured') {
    return 'La verificación pública no está configurada; se muestra la copia guardada en este dispositivo.'
  }
  return 'No está en el registro público, pero existe en este dispositivo.'
}

function invalidMessage(error: string): string {
  if (error === 'not_found') {
    return 'No se encontró un certificado válido con ese ID en el registro.'
  }
  if (error === 'network') {
    return 'No se pudo conectar con el registro de certificados. Revisa tu conexión e inténtalo de nuevo.'
  }
  if (error === 'not_configured') {
    return 'La verificación pública no está configurada en este entorno (faltan claves o endpoint).'
  }
  return `No se pudo verificar el certificado en este momento. ${error}`.trim()
}

export default function VerifyCertificate() {
  const [id, setId] = useState('')
  const [state, setState] = useState<State>({ status: 'idle' })
  const [copied, setCopied] = useState(false)
  const [localCerts, setLocalCerts] = useState<LocalCertificate[]>([])

  useEffect(() => {
    setLocalCerts(getLocalCertificates())
    const initial = getIdFromUrl()
    if (initial) {
      setId(initial.toUpperCase())
      void runVerify(initial)
    }
  }, [])

  async function runVerify(value?: string) {
    const code = (value ?? id).trim().toUpperCase()
    if (!code) {
      setState({
        status: 'invalid',
        message: 'Ingresa un ID de certificado.',
        retryable: false,
        code: '',
      })
      return
    }
    setState({ status: 'loading', code })
    const res = await verifyCertificate(code)
    if (res.ok && res.certificate) {
      setState({ status: 'valid', cert: res.certificate })
      return
    }

    const error = res.error ?? 'unknown'
    const local = getLocalCertificates().find((item) => item.id === code)
    if (local && (error === 'not_found' || error === 'network' || error === 'not_configured')) {
      setState({ status: 'local', cert: local, reason: error })
      return
    }

    setState({
      status: 'invalid',
      message: invalidMessage(error),
      retryable: error !== 'not_found',
      code,
    })
  }

  const shareUrl = id.trim() ? certificateShareUrl(id) : ''
  const registryConfigured =
    isSupabaseConfigured() || Boolean(import.meta.env.PUBLIC_CERTIFICATE_VERIFY_URL)

  async function copyLink(value = shareUrl) {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
      emitToast('Enlace copiado.', 'success')
    } catch {
      emitToast('No se pudo copiar el enlace.', 'error')
    }
  }

  return (
    <div class="mx-auto max-w-2xl space-y-4">
      <div class="rounded-2xl bg-base-200 p-5 sm:p-7">
        <p class="mono-label">RuntimeEnglish / Verify</p>
        <h1 class="font-pixel mt-1.5 text-[1.9rem] tracking-tight sm:text-[2.3rem]">
          Verificar certificado
        </h1>
        <p class="mt-2 text-[13px] leading-6 text-base-content/60">
          Comprueba la validez de un certificado oficial de RuntimeEnglish con su{' '}
          <span class="font-medium text-base-content/80">Certificate ID</span>.
        </p>

        <form
          class="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault()
            void runVerify()
          }}
        >
          <input
            value={id}
            onInput={(e) => setId((e.currentTarget as HTMLInputElement).value.toUpperCase())}
            placeholder="Ej. EE3DEL"
            class="input input-bordered h-11 flex-1 rounded-lg font-mono tracking-wider"
            aria-label="Certificate ID"
          />
          <button
            type="submit"
            class="btn btn-primary h-11 gap-2 rounded-lg px-5"
            disabled={state.status === 'loading'}
          >
            {state.status === 'loading' ? (
              <RefreshCw class="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck class="h-4 w-4" />
            )}
            {state.status === 'loading' ? 'Verificando...' : 'Verificar'}
          </button>
        </form>

        {!registryConfigured && (
          <p class="mt-2 text-[10.5px] leading-relaxed text-warning/80">
            El registro público no está configurado en esta build: solo se pueden comprobar
            certificados guardados en este dispositivo.
          </p>
        )}

        {shareUrl && (
          <div class="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-base-100/50 p-2">
            <span class="min-w-0 flex-1 truncate font-mono text-[10px] text-base-content/55">
              {shareUrl}
            </span>
            <button
              type="button"
              onClick={() => void copyLink()}
              class="flex items-center gap-1 rounded-md bg-base-200 px-2.5 py-1.5 text-[10px] font-medium hover:bg-base-300"
            >
              {copied ? <Check class="h-3 w-3" /> : <Copy class="h-3 w-3" />}{' '}
              {copied ? 'Copiado' : 'Copiar enlace'}
            </button>
            <a
              href={shareUrl}
              target="_blank"
              rel="noreferrer"
              class="flex items-center gap-1 rounded-md bg-base-200 px-2.5 py-1.5 text-[10px] font-medium hover:bg-base-300"
            >
              <ExternalLink class="h-3 w-3" /> Abrir
            </a>
          </div>
        )}

        {localCerts.length > 0 && (
          <div class="mt-3 flex flex-wrap items-center gap-1.5">
            <span class="text-[10px] text-base-content/40">En este dispositivo:</span>
            {localCerts.map((cert) => (
              <button
                key={cert.id}
                type="button"
                onClick={() => {
                  setId(cert.id)
                  void runVerify(cert.id)
                }}
                class="rounded-full bg-base-100/70 px-2.5 py-1 font-mono text-[10px] text-base-content/60 transition hover:text-base-content"
              >
                {cert.level} · {cert.id}
              </button>
            ))}
          </div>
        )}
      </div>

      {state.status === 'valid' && (
        <div class="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-5 sm:p-7">
          <div class="flex items-center gap-2 text-emerald-400">
            <ShieldCheck class="h-4 w-4" />
            <p class="text-xs font-semibold uppercase tracking-[0.2em]">Certificado verificado</p>
          </div>
          <h2 class="mt-3 text-2xl font-bold tracking-tight text-base-content">
            {state.cert.name}
          </h2>
          <p class="mt-1 text-sm text-base-content/70">
            English for Programmers · Technical English for Developers
          </p>
          <dl class="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt class="text-[10px] uppercase tracking-[0.18em] text-base-content/45">
                Certificate ID
              </dt>
              <dd class="mt-1 font-mono font-semibold">{state.cert.id}</dd>
            </div>
            <div>
              <dt class="text-[10px] uppercase tracking-[0.18em] text-base-content/45">
                Issued on
              </dt>
              <dd class="mt-1 font-medium">
                {new Date(state.cert.issued_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </dd>
            </div>
            <div>
              <dt class="text-[10px] uppercase tracking-[0.18em] text-base-content/45">
                Program / Nivel
              </dt>
              <dd class="mt-1 font-medium">
                {state.cert.program} · {displayCertificateLevel(state.cert.level)} ·{' '}
                {state.cert.status || 'valid'}
              </dd>
            </div>
          </dl>
          {state.cert.user_id && (
            <p class="mt-4 text-[11px] text-emerald-300/80">
              Este certificado está vinculado a una cuenta verificada en RuntimeEnglish.
            </p>
          )}
          <p class="mt-2 text-[11px] text-base-content/50">
            Resultado obtenido del registro verificable de RuntimeEnglish.
          </p>
        </div>
      )}

      {state.status === 'local' && (
        <div class="rounded-2xl border border-warning/25 bg-warning/[0.08] p-5 sm:p-7">
          <div class="flex items-center gap-2 text-warning">
            <ShieldAlert class="h-4 w-4" />
            <p class="text-xs font-semibold uppercase tracking-[0.2em]">Certificado local</p>
          </div>
          <h2 class="mt-3 text-2xl font-bold tracking-tight text-base-content">
            {state.cert.name}
          </h2>
          <p class="mt-1 text-sm text-base-content/70">
            RuntimeEnglish · {state.cert.level} · {state.cert.status || 'local'}
          </p>
          <dl class="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-[10px] uppercase tracking-[0.18em] text-base-content/45">
                Certificate ID
              </dt>
              <dd class="mt-1 font-mono font-semibold">{state.cert.id}</dd>
            </div>
            <div>
              <dt class="text-[10px] uppercase tracking-[0.18em] text-base-content/45">Emitido</dt>
              <dd class="mt-1 font-medium">
                {new Date(state.cert.issuedAt).toLocaleDateString('es-ES', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </dd>
            </div>
          </dl>
          <p class="mt-4 text-[11px] leading-relaxed text-base-content/55">
            {localReason(state.reason)}
          </p>
          <div class="mt-3 flex flex-wrap gap-2">
            <a
              href={route(`/certificate?level=${encodeURIComponent(state.cert.level)}`)}
              class="rounded-md bg-base-100/70 px-2.5 py-1.5 text-[10px] font-medium text-base-content/70 hover:bg-base-100"
            >
              Ver certificado
            </a>
            <button
              type="button"
              onClick={() => void copyLink(certificateShareUrl(state.cert.id))}
              class="flex items-center gap-1 rounded-md bg-base-100/70 px-2.5 py-1.5 text-[10px] font-medium text-base-content/70 hover:bg-base-100"
            >
              <Copy class="h-3 w-3" /> Copiar enlace
            </button>
          </div>
        </div>
      )}

      {state.status === 'invalid' && (
        <div class="rounded-2xl border border-base-content/10 bg-base-200 p-5 sm:p-7">
          <div class="flex items-center gap-2 text-base-content/60">
            <ShieldAlert class="h-4 w-4" />
            <p class="text-xs font-semibold uppercase tracking-[0.2em]">No verificado</p>
          </div>
          <p class="mt-2 text-sm leading-7 text-base-content/70">{state.message}</p>
          {state.retryable && state.code && (
            <button
              type="button"
              onClick={() => void runVerify(state.code)}
              class="mt-3 inline-flex items-center gap-1.5 rounded-md bg-base-100 px-3 py-1.5 text-[11px] font-medium text-base-content/70 transition hover:text-base-content"
            >
              <RefreshCw class="h-3.5 w-3.5" /> Reintentar
            </button>
          )}
        </div>
      )}
    </div>
  )
}
