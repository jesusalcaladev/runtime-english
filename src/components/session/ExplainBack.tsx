import { Check, Mic, PenLine } from 'lucide-preact'
import { useState } from 'preact/hooks'
import { type ExplainConcept, type ExplainResult, evaluateExplanation } from '../../lib/explainBack'
import { progressStore } from '../../lib/progress'

interface Props {
  concepts: ExplainConcept[]
}

/**
 * Feynman-style wrap-up: explain the lesson in your own words and see which
 * key ideas you left out. Optional, never blocks the session.
 */
export default function ExplainBack({ concepts }: Props) {
  const [text, setText] = useState('')
  const [result, setResult] = useState<ExplainResult | null>(null)
  const [listening, setListening] = useState(false)
  const [micError, setMicError] = useState<string | null>(null)

  if (concepts.length < 2) return null

  async function dictate() {
    if (listening) return
    setListening(true)
    setMicError(null)
    try {
      const { recognizeOnce } = await import('../../lib/speech')
      const response = await recognizeOnce()
      if (response.transcript) {
        setText((current) => `${current} ${response.transcript}`.trim())
      } else {
        setMicError(response.error ?? 'No se detectó voz.')
      }
    } catch {
      setMicError('No se pudo usar el micrófono.')
    } finally {
      setListening(false)
    }
  }

  return (
    <section class="mt-6 rounded-2xl bg-base-200/50 p-4">
      <div class="flex items-center gap-2">
        <PenLine class="h-4 w-4 text-accent" />
        <h2 class="text-[13px] font-medium">Explícalo con tus palabras</h2>
        <span class="ml-auto font-mono text-[9px] text-base-content/30">Opcional</span>
      </div>
      <p class="mt-1 text-[11px] leading-relaxed text-base-content/45">
        Resume la lección en inglés usando estas ideas. Te decimos cuáles te faltan.
      </p>

      <div class="mt-2 flex flex-wrap gap-1">
        {concepts.map((concept) => {
          const covered = result?.covered.includes(concept.term) ?? false
          return (
            <span
              key={concept.term}
              title={concept.hint}
              class={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9.5px] ${
                covered ? 'bg-accent/15 text-accent' : 'bg-base-100 text-base-content/40'
              }`}
            >
              {covered && <Check class="h-2.5 w-2.5" />}
              {concept.term}
            </span>
          )
        })}
      </div>

      <textarea
        value={text}
        onInput={(event) => {
          setText((event.target as HTMLTextAreaElement).value)
          if (result) setResult(null)
        }}
        rows={3}
        placeholder="In this lesson I learned…"
        aria-label="Tu explicación"
        class="mt-2 w-full resize-none rounded-lg bg-base-100 px-3 py-2.5 text-[13px] leading-relaxed text-base-content outline-none ring-1 ring-base-content/10 placeholder:text-base-content/25 focus:ring-accent/40"
        spellcheck={false}
      />

      <div class="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            const evaluation = evaluateExplanation(text, concepts)
            setResult(evaluation)
            progressStore.recordSpeaking({ kind: 'explain', score: evaluation.pct })
          }}
          disabled={!text.trim()}
          class="btn btn-primary btn-sm h-9 rounded-lg px-3 text-[11px] disabled:opacity-30"
        >
          Revisar mis ideas
        </button>
        <button
          type="button"
          onClick={() => void dictate()}
          disabled={listening}
          class="btn btn-ghost btn-sm h-9 gap-1.5 rounded-lg bg-base-100 px-3 text-[11px] text-base-content/60"
        >
          <Mic class="h-3.5 w-3.5" />
          {listening ? 'Escuchando…' : 'Dictar'}
        </button>
        {result && (
          <p class="min-w-0 flex-1 text-[11px] leading-relaxed text-base-content/50" role="status">
            Cubriste {result.covered.length} de {concepts.length}
            {result.missing.length > 0
              ? ` · te faltó: ${result.missing.join(', ')}`
              : ' · ¡ideas completas!'}
          </p>
        )}
      </div>
      {micError && (
        <p class="mt-1 text-[11px] text-error/80" role="status">
          {micError}
        </p>
      )}
    </section>
  )
}
