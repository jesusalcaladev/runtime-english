import { Check, Mic, RotateCcw, Send, X } from 'lucide-preact'
import { useState } from 'preact/hooks'
import { progressStore } from '../../lib/progress'
import { analyzeStandup, type StandupFeedback } from '../../lib/standup'

export default function StandupDrill() {
  const [text, setText] = useState('')
  const [feedback, setFeedback] = useState<StandupFeedback | null>(null)
  const [listening, setListening] = useState(false)
  const [liveText, setLiveText] = useState('')
  const [micError, setMicError] = useState<string | null>(null)

  const live = analyzeStandup(text)
  const shown = feedback ?? live
  const words = live.words

  async function dictate() {
    if (listening) return
    setListening(true)
    setLiveText('')
    setMicError(null)
    try {
      const { recognizeOnce } = await import('../../lib/speech')
      const response = await recognizeOnce('en-US', 60_000, (partial) => setLiveText(partial))
      if (response.transcript) {
        setText((current) => `${current} ${response.transcript}`.replace(/\s+/g, ' ').trim())
        setFeedback(null)
      } else {
        setMicError(response.error ?? 'No se detectó voz. Inténtalo otra vez.')
      }
    } catch {
      setMicError('No se pudo usar el micrófono.')
    } finally {
      setListening(false)
      setLiveText('')
    }
  }

  return (
    <div class="mx-auto max-w-2xl space-y-3">
      <header>
        <p class="mono-label flex items-center gap-2 text-accent/85">
          <Mic class="h-3.5 w-3.5" /> Práctica de speaking
        </p>
        <h1 class="font-pixel mt-2 text-[1.9rem] leading-tight tracking-tight sm:text-[2.4rem]">
          Tu standup diario
        </h1>
        <p class="hint-text mt-1 max-w-xl">
          Ayer · hoy · bloqueos, en inglés. Escríbelo o dítalo y te decimos qué falta.
        </p>
      </header>

      <section class="rounded-2xl bg-base-200/60 p-4 sm:p-5">
        <div class="flex flex-wrap gap-1.5">
          {shown.sections.map((section) => (
            <span
              key={section.id}
              class={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium ${
                section.covered ? 'bg-accent/15 text-accent' : 'bg-base-100 text-base-content/40'
              }`}
            >
              {section.covered ? <Check class="h-3 w-3" /> : <X class="h-3 w-3" />}
              {section.label}
            </span>
          ))}
          <span class="ml-auto font-mono text-[9.5px] text-base-content/30">{words} palabras</span>
        </div>

        <textarea
          value={text}
          onInput={(event) => {
            setText((event.target as HTMLTextAreaElement).value)
            setFeedback(null)
          }}
          rows={4}
          placeholder="Yesterday I… Today I will… No blockers / I'm blocked by…"
          aria-label="Tu standup"
          class="mt-2.5 w-full resize-none rounded-lg bg-base-100 px-3.5 py-3 text-[13px] leading-relaxed text-base-content outline-none ring-1 ring-base-content/10 placeholder:text-base-content/25 focus:ring-accent/40"
          spellcheck={false}
        />

        {listening && (
          <p class="mt-1.5 text-[11px] text-accent/85" aria-live="polite">
            Escuchando… {liveText && <span class="font-mono">{liveText}</span>}
          </p>
        )}
        {micError && (
          <p class="mt-1.5 text-[11px] text-error/80" role="status">
            {micError}
          </p>
        )}

        <div class="mt-2.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const result = analyzeStandup(text)
              setFeedback(result)
              progressStore.recordSpeaking({ kind: 'standup', score: result.score })
            }}
            disabled={!text.trim()}
            class="btn btn-primary h-10 gap-1.5 rounded-lg px-4 text-[12px] disabled:opacity-30"
          >
            <Send class="h-3.5 w-3.5" /> Revisar standup
          </button>
          <button
            type="button"
            onClick={() => void dictate()}
            disabled={listening}
            class={`btn btn-ghost h-10 gap-1.5 rounded-lg px-3 text-[12px] ${
              listening ? 'bg-error/12 text-error' : 'bg-base-100 text-base-content/60'
            }`}
          >
            <Mic class="h-4 w-4" /> {listening ? 'Detener' : 'Hablar'}
          </button>
          <button
            type="button"
            onClick={() => {
              setText('')
              setFeedback(null)
            }}
            disabled={!text}
            class="h-10 cursor-pointer rounded-lg px-2 text-[11px] text-base-content/35 transition hover:text-base-content/60 disabled:opacity-30"
          >
            <RotateCcw class="inline h-3 w-3" /> Limpiar
          </button>
        </div>
      </section>

      {feedback && (
        <section class="rounded-2xl bg-base-200/50 p-4">
          <div class="flex items-baseline justify-between gap-2">
            <p class="mono-label">Resultado</p>
            <p class="font-mono text-xl font-semibold leading-none text-accent">
              {feedback.score}
              <span class="text-[11px] font-normal text-base-content/35">/100</span>
            </p>
          </div>

          <ul class="mt-2 space-y-1">
            {feedback.sections.map((section) => (
              <li key={section.id} class="flex items-start gap-2 text-[12px] leading-relaxed">
                {section.covered ? (
                  <Check class="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                ) : (
                  <X class="mt-0.5 h-3.5 w-3.5 shrink-0 text-error/70" />
                )}
                <span class={section.covered ? 'text-base-content/70' : 'text-base-content/40'}>
                  <span class="font-medium">{section.label}</span> · {section.hint}
                </span>
              </li>
            ))}
          </ul>

          {feedback.tips.length > 0 && (
            <ul class="mt-2 space-y-1 border-t border-base-content/[0.06] pt-2">
              {feedback.tips.map((tip) => (
                <li key={tip} class="text-[11.5px] leading-relaxed text-base-content/55">
                  {tip}
                </li>
              ))}
            </ul>
          )}

          <p class="mt-3 rounded-lg bg-base-100/60 px-3 py-2 font-mono text-[11px] leading-relaxed text-base-content/55">
            <span class="font-sans font-medium text-accent/80">Modelo: </span>
            {feedback.model}
          </p>
        </section>
      )}
    </div>
  )
}
