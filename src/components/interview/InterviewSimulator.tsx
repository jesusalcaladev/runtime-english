import { ArrowRight, Award, Check, Clock, Mic, Play, RotateCcw, Target, X } from 'lucide-preact'
import { useEffect, useState } from 'preact/hooks'
import {
  buildInterviewReport,
  type DeliveryMetrics,
  type InterviewAnswer,
  type InterviewPrompt,
  type InterviewReport,
  type InterviewSessionRef,
  pickInterviewPrompts,
  scoreDelivery,
} from '../../lib/interviewSim'
import { getInterviewReadiness } from '../../lib/learning'
import { progressStore } from '../../lib/progress'
import { route } from '../../lib/routes'
import { useProgress } from '../../lib/useProgress'

interface Props {
  prompts: InterviewPrompt[]
  sessions?: InterviewSessionRef[]
}

type Phase = 'intro' | 'question' | 'report'

const QUESTION_COUNT = 5

function secondsFor(prompt: InterviewPrompt | undefined): number {
  if (!prompt) return 90
  return prompt.type === 'speak' ? 60 : prompt.type === 'write' ? 120 : 90
}

function formatSeconds(value: number): string {
  const seconds = Math.max(0, Math.round(value))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export default function InterviewSimulator({ prompts, sessions = [] }: Props) {
  const state = useProgress()
  const readiness = getInterviewReadiness(state)

  const [phase, setPhase] = useState<Phase>('intro')
  const [selected, setSelected] = useState<InterviewPrompt[]>([])
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [answers, setAnswers] = useState<InterviewAnswer[]>([])
  const [report, setReport] = useState<InterviewReport | null>(null)
  const [deadline, setDeadline] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [listening, setListening] = useState(false)
  const [micError, setMicError] = useState<string | null>(null)
  const [delivery, setDelivery] = useState<DeliveryMetrics | null>(null)

  const current = selected[index]
  const limit = secondsFor(current)
  const remaining = phase === 'question' ? Math.max(0, Math.ceil((deadline - now) / 1000)) : limit

  // One ticking clock per question, based on a deadline (no drift).
  useEffect(() => {
    if (phase !== 'question') return
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [phase])

  // Time is up: hand in whatever was written (empty counts as skipped).
  useEffect(() => {
    if (phase !== 'question' || deadline === 0 || now < deadline) return
    submitAnswer(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, deadline, phase])

  function start() {
    const picked = pickInterviewPrompts(prompts, Math.min(QUESTION_COUNT, prompts.length))
    if (picked.length === 0) return
    setSelected(picked)
    setIndex(0)
    setAnswers([])
    setAnswer('')
    setDelivery(null)
    setReport(null)
    setDeadline(Date.now() + secondsFor(picked[0]) * 1000)
    setNow(Date.now())
    setPhase('question')
  }

  function submitAnswer(skipped: boolean) {
    if (!current) return
    const entry: InterviewAnswer = {
      promptId: current.id,
      answer,
      seconds: Math.max(0, limit - remaining),
      skipped: skipped || !answer.trim(),
      ...(delivery ? { delivery } : {}),
    }
    const nextAnswers = [...answers, entry]
    setAnswers(nextAnswers)
    if (index + 1 >= selected.length) {
      publishReport(nextAnswers)
      return
    }
    const nextPrompt = selected[index + 1]
    setIndex(index + 1)
    setAnswer('')
    setDelivery(null)
    setDeadline(Date.now() + secondsFor(nextPrompt) * 1000)
    setNow(Date.now())
  }

  function publishReport(finalAnswers: InterviewAnswer[]) {
    const nextReport = buildInterviewReport(selected, finalAnswers, sessions)
    setReport(nextReport)
    progressStore.recordSpeaking({
      kind: 'interview',
      score: nextReport.score,
      ...(nextReport.delivery
        ? { wpm: nextReport.delivery.wpm, fillerRate: nextReport.delivery.fillerRate }
        : {}),
    })
    setPhase('report')
  }

  function finishNow() {
    publishReport(answers)
  }

  async function dictate() {
    if (listening) return
    setListening(true)
    setMicError(null)
    try {
      const { recognizeOnce } = await import('../../lib/speech')
      const response = await recognizeOnce()
      if (response.transcript) {
        setAnswer((text) => `${text} ${response.transcript}`.trim())
        setDelivery(scoreDelivery(response.transcript, response.speechDurationMs))
      } else {
        setMicError(response.error ?? 'No se detectó voz.')
      }
    } catch {
      setMicError('No se pudo usar el micrófono.')
    } finally {
      setListening(false)
    }
  }

  if (phase === 'intro') {
    return (
      <div class="mx-auto max-w-2xl">
        <section class="relative overflow-hidden rounded-2xl bg-base-200/60 p-5 sm:p-7">
          <div class="dot-grid pointer-events-none absolute inset-0" aria-hidden="true" />
          <div class="relative">
            <p class="mono-label flex items-center gap-2 text-accent/85">
              <Award class="h-3.5 w-3.5" /> Simulacro de entrevista
            </p>
            <h1 class="font-pixel mt-2 text-[1.9rem] leading-tight tracking-tight sm:text-[2.4rem]">
              Prepárate como en la entrevista real
            </h1>
            <p class="mt-2 max-w-xl text-[13px] leading-6 text-base-content/55">
              {Math.min(QUESTION_COUNT, prompts.length)} preguntas de la ruta de entrevistas, con
              tiempo límite y un informe al final. Sin pistas hasta que termines.
            </p>

            <div class="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-base-content/[0.06] sm:grid-cols-4">
              {[
                { label: 'Preparación', value: `${readiness.score}%` },
                {
                  label: 'Ruta hecha',
                  value: `${readiness.sessionsDone}/${readiness.sessionsTotal}`,
                },
                { label: 'Precisión', value: `${readiness.accuracy}%` },
                { label: 'Retención', value: `${readiness.retentionRate}%` },
              ].map((stat) => (
                <div key={stat.label} class="bg-base-200 px-3 py-2.5">
                  <p class="truncate text-[9px] text-base-content/40">{stat.label}</p>
                  <p class="mt-0.5 font-mono text-[13px] font-semibold leading-none">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <ul class="mt-4 space-y-1.5 text-[11.5px] leading-relaxed text-base-content/50">
              <li class="flex items-start gap-2">
                <Clock class="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent/70" /> Tiempo límite por
                pregunta (60-120 s según el tipo).
              </li>
              <li class="flex items-start gap-2">
                <Mic class="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent/70" /> Puedes escribir o dictar
                tu respuesta.
              </li>
              <li class="flex items-start gap-2">
                <Target class="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent/70" /> Rúbrica local:
                claridad, estructura (contexto-acción-resultado), vocabulario y longitud.
              </li>
            </ul>

            <button
              type="button"
              onClick={start}
              disabled={prompts.length === 0}
              class="btn btn-primary mt-5 h-11 gap-2 rounded-xl px-5 text-[13px] disabled:opacity-40"
            >
              <Play class="h-4 w-4 fill-current" /> Empezar simulacro
            </button>
            {prompts.length === 0 && (
              <p class="mt-2 text-[11px] text-warning/80">
                No hay preguntas abiertas de entrevista en esta versión.
              </p>
            )}
          </div>
        </section>
      </div>
    )
  }

  if (phase === 'question' && current) {
    return (
      <div class="mx-auto max-w-2xl">
        <section class="rounded-2xl bg-base-200/60 p-4 sm:p-6">
          <div class="flex items-center justify-between gap-2">
            <p class="mono-label text-accent/85">
              Pregunta {index + 1} / {selected.length}
            </p>
            <span
              class={`flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] ${
                remaining <= 15 ? 'bg-error/12 text-error' : 'bg-base-100 text-base-content/50'
              }`}
            >
              <Clock class="h-3 w-3" /> {formatSeconds(remaining)}
            </span>
          </div>
          <div class="mt-2 h-1 overflow-hidden rounded-full bg-base-content/[0.08]">
            <div
              class={`h-full rounded-full transition-[width] duration-300 ${remaining <= 15 ? 'bg-error/70' : 'bg-accent/70'}`}
              style={{ width: `${Math.min(100, (remaining / limit) * 100)}%` }}
            />
          </div>

          <p class="mono-label mt-4 text-base-content/35">{current.sessionTitle}</p>
          <h2 class="mt-1 text-balance text-[16px] font-medium leading-relaxed text-base-content/90 sm:text-[18px]">
            {current.prompt}
          </h2>

          <textarea
            value={answer}
            onInput={(event) => setAnswer((event.target as HTMLTextAreaElement).value)}
            rows={5}
            placeholder="Responde como en la entrevista: contexto, qué hiciste y resultado…"
            aria-label="Tu respuesta"
            class="mt-3 w-full resize-none rounded-xl bg-base-100 px-3.5 py-3 text-[13px] leading-relaxed text-base-content outline-none ring-1 ring-base-content/10 placeholder:text-base-content/25 focus:ring-accent/40"
            spellcheck={false}
          />

          {delivery && (
            <p class="mt-1 font-mono text-[10px] text-base-content/45" aria-live="polite">
              Entrega: <span class="text-accent">{delivery.wpm} ppm</span> · {delivery.fillerRate}%
              muletillas · {delivery.seconds}s hablados
            </p>
          )}
          {micError && (
            <p class="mt-1 text-[11px] text-error/80" role="status">
              {micError}
            </p>
          )}

          <div class="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => submitAnswer(false)}
              class="btn btn-primary h-10 gap-1.5 rounded-lg px-4 text-[12px]"
            >
              <Check class="h-4 w-4" /> Enviar respuesta
            </button>
            <button
              type="button"
              onClick={() => void dictate()}
              disabled={listening}
              class="btn btn-ghost h-10 gap-1.5 rounded-lg bg-base-100 px-3 text-[12px] text-base-content/60"
            >
              <Mic class="h-4 w-4" /> {listening ? 'Escuchando…' : 'Dictar'}
            </button>
            <button
              type="button"
              onClick={() => submitAnswer(true)}
              class="h-10 cursor-pointer rounded-lg px-2.5 text-[11px] text-base-content/35 transition hover:text-base-content/60"
            >
              Saltar
            </button>
            {answers.length > 0 && (
              <button
                type="button"
                onClick={finishNow}
                class="ml-auto h-10 cursor-pointer rounded-lg px-2.5 text-[11px] text-base-content/35 transition hover:text-base-content/60"
              >
                Terminar ahora
              </button>
            )}
          </div>
        </section>
      </div>
    )
  }

  // Report
  const result = report ?? buildInterviewReport(selected, answers, sessions)
  return (
    <div class="mx-auto max-w-2xl space-y-3">
      <section class="rounded-2xl bg-base-200/60 p-5 sm:p-6">
        <p class="mono-label flex items-center gap-2 text-accent/85">
          <Award class="h-3.5 w-3.5" /> Informe del simulacro
        </p>
        <div class="mt-2 flex flex-wrap items-end gap-3">
          <p class="font-mono text-4xl font-semibold leading-none text-accent">
            {result.score}
            <span class="text-base font-normal text-base-content/35">/100</span>
          </p>
          <p class="text-[11px] text-base-content/45">
            {result.answered} de {result.total} respondidas · media{' '}
            {formatSeconds(result.averageSeconds)} por respuesta
          </p>
        </div>

        <div class="mt-4 space-y-2">
          {(
            [
              ['Claridad', result.dimensions.clarity, 'peso 25%'],
              ['Estructura', result.dimensions.star, 'peso 35%'],
              ['Vocabulario', result.dimensions.vocabulary, 'peso 20%'],
              ['Longitud', result.dimensions.length, 'peso 20%'],
            ] as const
          ).map(([label, value]) => (
            <div key={label} class="flex items-center gap-2">
              <span class="w-20 shrink-0 text-[10.5px] text-base-content/45">{label}</span>
              <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-base-content/[0.08]">
                <div class="h-full rounded-full bg-accent/70" style={{ width: `${value}%` }} />
              </div>
              <span class="w-8 shrink-0 text-right font-mono text-[10px] text-base-content/40">
                {value}
              </span>
            </div>
          ))}
        </div>

        {result.delivery && (
          <div class="mt-3 rounded-xl bg-base-100/50 px-3 py-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10.5px] font-medium text-base-content/50">
                Entrega hablada ({result.delivery.samples} respuesta
                {result.delivery.samples === 1 ? '' : 's'})
              </span>
              <span class="font-mono text-[10px] font-medium text-accent">
                {result.delivery.score}
              </span>
            </div>
            <div class="mt-1.5 h-1 overflow-hidden rounded-full bg-base-content/[0.08]">
              <div
                class="h-full rounded-full bg-accent/70"
                style={{ width: `${result.delivery.score}%` }}
              />
            </div>
            <p class="mt-1 font-mono text-[9.5px] text-base-content/40">
              {result.delivery.wpm} ppm · {result.delivery.fillerRate}% muletillas
            </p>
          </div>
        )}

        <div class="mt-4 space-y-1.5">
          {result.tips.map((tip) => (
            <p key={tip.key} class="text-[11.5px] leading-relaxed text-base-content/55">
              <span class="font-medium text-base-content/80">{tip.label}:</span> {tip.tip}
            </p>
          ))}
        </div>

        {result.recommendations.length > 0 && (
          <div class="mt-4 border-t border-base-content/[0.06] pt-3">
            <p class="mono-label">Para mejorar</p>
            <div class="mt-1.5 space-y-0.5">
              {result.recommendations.map((rec) => (
                <a
                  key={rec.slug}
                  href={route(`/session/${rec.slug}`)}
                  class="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[11.5px] text-base-content/65 transition hover:bg-base-100/60 hover:text-base-content"
                >
                  <span class="min-w-0">
                    <span class="block truncate font-medium">{rec.title}</span>
                    <span class="block truncate text-[10px] text-base-content/40">
                      {rec.reason}
                    </span>
                  </span>
                  <ArrowRight class="h-3.5 w-3.5 shrink-0 text-base-content/30" />
                </a>
              ))}
            </div>
          </div>
        )}

        <div class="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={start}
            class="btn btn-primary h-10 gap-1.5 rounded-lg px-4 text-[12px]"
          >
            <RotateCcw class="h-3.5 w-3.5" /> Repetir simulacro
          </button>
          <a
            href={route('/practice?mode=interview')}
            class="btn btn-ghost h-10 gap-1.5 rounded-lg bg-base-100 px-3 text-[12px] text-base-content/65"
          >
            Practicar ejercicios <ArrowRight class="h-3.5 w-3.5" />
          </a>
          <a
            href={route('/progress')}
            class="btn btn-ghost h-10 gap-1.5 rounded-lg px-3 text-[12px] text-base-content/50"
          >
            Ver mi progreso
          </a>
        </div>
      </section>

      <section class="rounded-2xl bg-base-200/40 p-4">
        <p class="mono-label">Respuestas</p>
        <div class="mt-2 divide-y divide-base-content/[0.06]">
          {result.perQuestion.map((item) => (
            <details key={item.prompt.id} class="group py-2.5">
              <summary class="flex cursor-pointer list-none items-center gap-2 text-[12px] text-base-content/70">
                <span
                  class={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[10px] ${
                    item.scores.total >= 70
                      ? 'bg-accent/15 text-accent'
                      : item.scores.total >= 45
                        ? 'bg-warning/12 text-warning'
                        : 'bg-error/12 text-error'
                  }`}
                >
                  {item.scores.total}
                </span>
                <span class="min-w-0 flex-1 truncate">{item.prompt.prompt}</span>
                <span class="shrink-0 font-mono text-[9px] text-base-content/30">
                  {formatSeconds(item.seconds)}
                </span>
              </summary>
              <div class="mt-2 space-y-2 pl-8">
                <div class="flex flex-wrap gap-1">
                  {(
                    [
                      ['Contexto', item.star.context],
                      ['Acción', item.star.action],
                      ['Resultado', item.star.result],
                    ] as const
                  ).map(([label, ok]) => (
                    <span
                      key={label}
                      class={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-medium ${
                        ok ? 'bg-accent/12 text-accent' : 'bg-base-200 text-base-content/35'
                      }`}
                    >
                      {ok ? <Check class="h-2.5 w-2.5" /> : <X class="h-2.5 w-2.5" />}
                      {label}
                    </span>
                  ))}
                </div>
                <p class="text-[11.5px] leading-relaxed text-base-content/60">{item.answer}</p>
                {item.prompt.reference && (
                  <p class="rounded-lg bg-base-100/60 px-2.5 py-2 text-[11px] leading-relaxed text-base-content/50">
                    <span class="font-medium text-accent/80">Modelo: </span>
                    {item.prompt.reference}
                  </p>
                )}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
