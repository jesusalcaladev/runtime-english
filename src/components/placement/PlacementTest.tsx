import { Check, ChevronRight, RotateCcw, Sparkles } from 'lucide-preact'
import { useState } from 'preact/hooks'
import { getSessionBySlug } from '../../data/curriculum'
import { useUiStage } from '../../hooks/useUiStage'
import { tAction } from '../../lib/i18n'
import {
  loadPlacementResult,
  nextPlacementQuestionIndex,
  PLACEMENT_QUESTIONS,
  PLACEMENT_START_SLUG,
  type PlacementResult,
  savePlacementResult,
  scorePlacement,
  shouldStopPlacement,
} from '../../lib/placement'
import { progressStore } from '../../lib/progress'
import { route } from '../../lib/routes'
import { recommendPlan, toStudyPlan } from '../../lib/studyPlan'
import { useProgress } from '../../lib/useProgress'

const emptyAnswers = () => PLACEMENT_QUESTIONS.map(() => null)

export default function PlacementTest() {
  const stage = useUiStage()
  const settings = useProgress().settings
  const [answers, setAnswers] = useState<(number | null)[]>(emptyAnswers)
  const [current, setCurrent] = useState(() => nextPlacementQuestionIndex([]))
  const [done, setDone] = useState(false)
  const [result, setResult] = useState<PlacementResult | null>(() => loadPlacementResult())

  const question = current >= 0 ? PLACEMENT_QUESTIONS[current] : null
  const answered = answers.filter((answer) => answer !== null).length

  function choose(optionIndex: number) {
    if (!question) return
    setAnswers((previous) => {
      const next = [...previous]
      next[current] = optionIndex
      return next
    })
  }

  function next() {
    const upcoming = nextPlacementQuestionIndex(answers)
    if (shouldStopPlacement(answers) || upcoming === -1) {
      setDone(true)
      return
    }
    setCurrent(upcoming)
  }

  function finish() {
    const scored = { ...scorePlacement(answers), total: Math.max(answered, 1) }
    setResult(scored)
    savePlacementResult(scored)
    const diagnostic = {
      level: scored.level,
      score: Math.round((scored.correct / scored.total) * 100),
      completedAt: Date.now(),
    }
    progressStore.setSettings({
      diagnostic,
      plan: toStudyPlan(recommendPlan(settings.goal ?? 'all', diagnostic)),
      planIntroDismissed: false,
    })
  }

  function restart() {
    setAnswers(emptyAnswers())
    setCurrent(0)
    setDone(false)
    setResult(null)
  }

  if (result) {
    const slug = PLACEMENT_START_SLUG[result.level]
    const session = getSessionBySlug(slug)?.session
    return (
      <div class="space-y-4 rounded-2xl bg-base-200 p-5 sm:p-6">
        <div class="flex items-center gap-2">
          <Sparkles class="h-4 w-4 text-accent" />
          <p class="mono-label text-accent/85">{tAction(stage, 'yourLevel')}</p>
        </div>
        <p class="font-pixel text-4xl text-base-content/90">{result.level}</p>
        <p class="text-[13px] leading-relaxed text-base-content/65">
          Acertaste {result.correct} de {result.total} preguntas. Puedes empezar por donde mejor
          encaja contigo y saltarte lo que ya dominas.
        </p>
        {session && (
          <div class="rounded-xl bg-base-100/70 p-4">
            <p class="text-[11px] text-base-content/45">{tAction(stage, 'firstSession')}</p>
            <p class="mt-1 text-[14px] font-medium text-base-content/85">{session.title}</p>
            <p class="mt-0.5 text-[11px] text-base-content/45">{session.step}</p>
          </div>
        )}
        <div class="flex flex-wrap gap-2">
          <a href={route(`/session/${slug}`)} class="btn btn-primary btn-sm gap-1.5 rounded-lg">
            {tAction(stage, 'goToSession')} <ChevronRight class="h-3.5 w-3.5" />
          </a>
          <button type="button" onClick={restart} class="btn btn-sm gap-1.5 rounded-lg bg-base-100">
            <RotateCcw class="h-3.5 w-3.5" /> {tAction(stage, 'repeatTest')}
          </button>
        </div>
        <p class="text-[10px] text-base-content/35">
          Resultado guardado en este dispositivo. La ruta completa sigue disponible desde el inicio.
        </p>
      </div>
    )
  }

  if (done || !question) {
    return (
      <div class="rounded-2xl bg-base-200 p-6 text-center">
        <p class="text-[14px] text-base-content/80">
          El test adaptativo ya tiene suficiente información ({answered} preguntas).
        </p>
        <button type="button" onClick={finish} class="btn btn-primary btn-sm mt-3 rounded-lg">
          Ver mi nivel
        </button>
      </div>
    )
  }

  const picked = answers[current]
  return (
    <div class="space-y-4 rounded-2xl bg-base-200 p-5 sm:p-6">
      <div class="flex items-center justify-between gap-2">
        <p class="mono-label text-accent/85">
          {tAction(stage, 'questionOf')} {answered + 1}
          <span class="text-base-content/30"> · adaptativo</span>
        </p>
        <span class="rounded-full bg-base-100/70 px-2.5 py-1 font-mono text-[10px] text-base-content/45">
          {question.level}
        </span>
      </div>
      <div class="h-1 overflow-hidden rounded-full bg-base-300">
        <div
          class="h-full rounded-full bg-accent transition-[width] duration-300"
          style={{ width: `${(answered / PLACEMENT_QUESTIONS.length) * 100}%` }}
        />
      </div>
      <p class="font-mono text-[16px] leading-relaxed text-base-content/90">{question.prompt}</p>
      <div class="space-y-1.5">
        {question.options.map((option, index) => (
          <button
            key={option}
            type="button"
            onClick={() => choose(index)}
            aria-label={`${String.fromCharCode(65 + index)} ${option}`}
            class={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left font-mono text-[13px] transition ${picked === index ? 'bg-accent/12 text-accent ring-1 ring-accent/25' : 'bg-base-100/70 text-base-content/70 hover:bg-base-100'}`}
          >
            <span
              aria-hidden="true"
              class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-base-100 font-mono text-[9px]"
            >
              {picked === index ? <Check class="h-3 w-3" /> : String.fromCharCode(65 + index)}
            </span>
            {option}
          </button>
        ))}
      </div>
      <div class="flex items-center justify-between gap-2">
        <span class="font-mono text-[9.5px] text-base-content/30">
          {answered}/{PLACEMENT_QUESTIONS.length} preguntas
        </span>
        <button
          type="button"
          onClick={next}
          disabled={picked === undefined || picked === null}
          class="btn btn-primary btn-sm gap-1.5 rounded-lg disabled:opacity-30"
        >
          {tAction(stage, 'next')}
          <ChevronRight class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
