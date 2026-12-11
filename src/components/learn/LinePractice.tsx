import { Check, Mic, PenLine, Volume2, X } from 'lucide-preact'
import { useEffect, useMemo, useState } from 'preact/hooks'
import type { VideoCue } from '../../data/learningResources'
import { tAction } from '../../lib/i18n'

interface Props {
  cue: VideoCue | null
  stage: 'es' | 'mixed' | 'en'
}

function normalize(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
}

/** Rellena el hueco con el fragmento resaltado de la línea que suena ahora. */
export default function LinePractice({ cue, stage }: Props) {
  const [value, setValue] = useState('')
  const [status, setStatus] = useState<'idle' | 'right' | 'wrong'>('idle')
  const [listening, setListening] = useState(false)
  const [score, setScore] = useState<number | null>(null)

  const phrase = cue?.highlight?.[0]?.trim() ?? ''
  const prompt = useMemo(() => {
    if (!cue || !phrase) return ''
    const index = cue.en.toLowerCase().indexOf(phrase.toLowerCase())
    if (index < 0) return cue.en
    return `${cue.en.slice(0, index)}______${cue.en.slice(index + phrase.length)}`
  }, [cue, phrase])

  useEffect(() => {
    setValue('')
    setStatus('idle')
    setScore(null)
  }, [cue?.start])

  if (!cue || !phrase) return null

  function check() {
    if (!value.trim()) return
    setStatus(normalize(value) === normalize(phrase) ? 'right' : 'wrong')
  }

  async function repeat() {
    if (!cue || listening) return
    setListening(true)
    setScore(null)
    try {
      const { recognizeOnce, speechMatchScore } = await import('../../lib/speech')
      const result = await recognizeOnce()
      if (result.supported) {
        setScore(Math.round(speechMatchScore(cue.en, result.transcript) * 100))
      }
    } catch {
      setScore(null)
    } finally {
      setListening(false)
    }
  }

  return (
    <div class="rounded-2xl bg-base-100/60 p-3.5 ring-1 ring-accent/10">
      <div class="flex items-center gap-2">
        <PenLine class="h-3.5 w-3.5 text-accent/80" />
        <p class="mono-label text-accent/80">{tAction(stage, 'linePractice')}</p>
      </div>
      <p class="mt-2 rounded-lg bg-base-100 px-3 py-2 text-[13px] leading-relaxed text-base-content/85">
        {prompt}
      </p>
      {cue.es && <p class="mt-1 text-[11px] text-base-content/50">{cue.es}</p>}
      <div class="mt-2 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          data-speak={cue.en}
          aria-label="Escuchar línea"
          class="inline-flex h-8 items-center gap-1.5 rounded-full bg-base-100 px-3 text-[11px] text-base-content/65 transition hover:text-base-content"
        >
          <Volume2 class="h-3.5 w-3.5" /> Escuchar
        </button>
        <button
          type="button"
          onClick={() => void repeat()}
          disabled={listening}
          aria-label="Repetir con micrófono"
          class={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] transition ${
            listening ? 'bg-error/12 text-error' : 'bg-accent/12 text-accent hover:bg-accent/20'
          }`}
        >
          <Mic class="h-3.5 w-3.5" /> {listening ? 'Escuchando…' : 'Repetir'}
        </button>
        {score !== null && (
          <span class={`font-mono text-[11px] ${score >= 72 ? 'text-success' : 'text-warning'}`}>
            {score}% parecido
          </span>
        )}
      </div>
      <div class="mt-2 flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={value}
          onInput={(event) => {
            setValue((event.target as HTMLInputElement).value)
            if (status !== 'idle') setStatus('idle')
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') check()
          }}
          placeholder={tAction(stage, 'linePracticePlaceholder')}
          aria-label={tAction(stage, 'linePracticePlaceholder')}
          class="min-w-0 flex-1 rounded-lg bg-base-100 px-3 py-2 text-[12px] text-base-content/85 outline-none ring-1 ring-base-content/10 placeholder:text-base-content/35 focus:ring-accent/40"
        />
        <button
          type="button"
          onClick={check}
          disabled={!value.trim()}
          class="btn btn-sm btn-primary rounded-xl disabled:opacity-30"
        >
          {tAction(stage, 'check')}
        </button>
      </div>
      {status === 'right' && (
        <p class="mt-2 flex items-center gap-1.5 text-[11px] text-success">
          <Check class="h-3.5 w-3.5" /> {tAction(stage, 'linePracticeRight')}
        </p>
      )}
      {status === 'wrong' && (
        <p class="mt-2 flex items-center gap-1.5 text-[11px] text-error">
          <X class="h-3.5 w-3.5" /> {tAction(stage, 'linePracticeWrong')}{' '}
          <span class="font-mono text-accent">{phrase}</span>
        </p>
      )}
    </div>
  )
}
