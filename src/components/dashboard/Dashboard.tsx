import {
  ArrowUpRight,
  Award,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Flame,
  Layers,
  Lightbulb,
  MessagesSquare,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-preact'
import type { ComponentChildren, ComponentType } from 'preact'
import { useEffect, useLayoutEffect, useState } from 'preact/hooks'
import type { NavModule } from '../../data/curriculum'
import { CERTIFICATE_LEVELS, getLevelStats, isLevelComplete } from '../../lib/certificateLevels'
import { aggregateErrorPatterns } from '../../lib/errorPatterns'
import { getUiStage, t, tAction } from '../../lib/i18n'
import {
  getInterviewReadiness,
  getRecommendedNextSession,
  getRetentionStats,
} from '../../lib/learning'
import { getDuePhraseEntries, getReviewStats } from '../../lib/progress'
import { route } from '../../lib/routes'
import { warmSpeechEngine } from '../../lib/speech'
import {
  getConsistencyFeedback,
  getConsistencyStats,
  getLearningRecommendations,
} from '../../lib/studyPlan'
import { getTodayPlan } from '../../lib/todayPlan'
import { getTodayPlanDone, toggleTodayPlanStep } from '../../lib/todayPlanProgress'
import type { Level } from '../../lib/types'
import { useProgress } from '../../lib/useProgress'
import Mascot from '../ui/Mascot'
import AcademyLanding from './AcademyLanding'
import Roadmap from './Roadmap'

interface Props {
  modules: NavModule[]
  totalExercises: number
  totalAchievements: number
  exerciseIds: string[]
}

const LEVEL_LABELS = ['Rookie', 'Junior', 'Mid', 'Senior', 'Staff', 'Principal']

function readLevelParam(): Level | null {
  const value = new URLSearchParams(window.location.search).get('level')
  return value === 'A1-A2' || value === 'B1-B2' || value === 'C1-C2' ? value : null
}

export default function Dashboard({
  modules,
  totalExercises,
  totalAchievements,
  exerciseIds,
}: Props) {
  const state = useProgress()
  const stage = getUiStage(state)
  const [showHabits, setShowHabits] = useState(false)
  const [showPatterns, setShowPatterns] = useState(false)
  const [levelParam, setLevelParam] = useState<Level | null>(readLevelParam)
  const [todayDone, setTodayDone] = useState<string[]>(() => getTodayPlanDone())

  useEffect(() => {
    const sync = () => setLevelParam(readLevelParam())
    const onSelect = (event: Event) => {
      const level = (event as CustomEvent<string>).detail
      setLevelParam(level === 'A1-A2' || level === 'B1-B2' || level === 'C1-C2' ? level : null)
    }
    window.addEventListener('popstate', sync)
    document.addEventListener('astro:after-swap', sync)
    window.addEventListener('runtimeenglish:select-level', onSelect)
    return () => {
      window.removeEventListener('popstate', sync)
      document.removeEventListener('astro:after-swap', sync)
      window.removeEventListener('runtimeenglish:select-level', onSelect)
    }
  }, [])

  useLayoutEffect(() => {
    // El skeleton es un overlay con animate-pulse: se quita antes del primer
    // paint, justo cuando el dashboard real ya está montado. Así no parpadea
    // encima del contenido aunque el listener del evento se registrara tarde.
    document.getElementById('dashboard-skeleton')?.remove()
  }, [])

  useEffect(() => {
    try {
      warmSpeechEngine()
    } catch {}
    window.dispatchEvent(new CustomEvent('runtimeenglish:dashboard-ready'))
  }, [])

  const allSessions = modules.flatMap((module) =>
    module.sessions.map((session) => ({ ...session, module })),
  )
  const currentLevel =
    CERTIFICATE_LEVELS.find(
      (entry) => entry.state === 'active' && !isLevelComplete(entry.level, state),
    ) ?? CERTIFICATE_LEVELS[CERTIFICATE_LEVELS.length - 1]
  const selectedLevel: Level = levelParam ?? currentLevel.level
  const now = Date.now()
  const recommendation = getRecommendedNextSession(state, now, selectedLevel)
  const today = getTodayPlan(state, { now, level: selectedLevel })
  const readiness = getInterviewReadiness(state, now)
  const retention = getRetentionStats(state)
  const nextSession =
    allSessions.find((session) => session.id === recommendation.sessionId) ??
    allSessions
      .filter((session) => session.module.level === selectedLevel)
      .find((session) => !state.completedSessions[session.id]) ??
    allSessions.find((session) => !state.completedSessions[session.id]) ??
    allSessions[allSessions.length - 1]

  const levelTabs = CERTIFICATE_LEVELS.map((info) => {
    const stats = getLevelStats(info.level, state)
    const pct = stats.sessions === 0 ? 0 : Math.round((stats.doneSessions / stats.sessions) * 100)
    return { ...info, pct, complete: isLevelComplete(info.level, state) }
  })

  function selectLevel(level: Level) {
    if (typeof window === 'undefined') return
    window.history.replaceState(null, '', route(`/?level=${level}`))
    setLevelParam(level)
    window.dispatchEvent(new CustomEvent('runtimeenglish:select-level', { detail: level }))
  }

  const doneExercises = Object.keys(state.completedExercises).length
  const pct = totalExercises === 0 ? 0 : Math.round((doneExercises / totalExercises) * 100)
  const unlockedAchievements = Object.keys(state.achievements).length
  const levelCertificateReady = isLevelComplete(selectedLevel, state)
  const xpLevel = Math.max(1, Math.floor(state.xp / 150) + 1)
  const intoLevel = state.xp % 150
  const levelLabel = LEVEL_LABELS[Math.min(LEVEL_LABELS.length - 1, xpLevel - 1)]

  const a1Modules = modules.filter((module) => module.level === 'A1-A2')
  const a1Done = a1Modules
    .flatMap((module) => module.sessions)
    .filter((session) => state.completedSessions[session.id]).length
  const a1Total = a1Modules.flatMap((module) => module.sessions).length
  const cefr =
    a1Total > 0 && a1Done / a1Total >= 0.9
      ? 'B1-B2'
      : a1Done / Math.max(a1Total, 1) >= 0.5
        ? 'A2 → B1'
        : 'A1-A2'

  const greeting =
    stage === 'es'
      ? `Hola${state.settings.name ? `, ${state.settings.name}` : ''}.`
      : `Hey${state.settings.name ? `, ${state.settings.name}` : ''}.`

  const attemptedExercises = Object.keys(state.attempts).length
  // Retries are progress, not extra failures: measure solved vs exercises tried.
  const accuracy =
    attemptedExercises === 0
      ? 0
      : Math.min(100, Math.round((doneExercises / attemptedExercises) * 100))
  const review = getReviewStats(state, exerciseIds, Date.now())
  const duePhrases = getDuePhraseEntries(state).length
  const consistency = getConsistencyStats(state)
  const plan = state.settings.plan
  const hardPhraseCount = Object.values(state.phrasebook ?? {}).filter(
    (p) => p.difficulty === 'hard',
  ).length
  const recommendations = getLearningRecommendations(state, {
    due: review.due,
    weak: review.weak,
    unseen: review.unseen,
    nextSessionSlug: nextSession.slug,
    hardPhraseCount,
    duePhrases,
  })
  const consistencyTips = getConsistencyFeedback(consistency, plan)
  const weakRate =
    attemptedExercises === 0 ? 0 : Math.round((review.weak / attemptedExercises) * 100)
  const recentErrorEvents = (state.errorEvents ?? []).slice(-120)
  const errorPatterns = aggregateErrorPatterns(recentErrorEvents).slice(0, 5)

  if (!state.settings.onboarded) {
    return (
      <div class="app-container">
        <AcademyLanding
          modules={modules}
          totalExercises={totalExercises}
          totalAchievements={totalAchievements}
        />
      </div>
    )
  }

  return (
    <div class="app-container animate-fade-up">
      {/* Acción inmediata: continuar la sesión y, si toca, repasar. */}
      <section class="relative mt-2 overflow-hidden rounded-[24px] bg-base-200 p-4 sm:rounded-[28px] sm:p-7">
        <div class="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-accent/[0.07] blur-3xl" />
        <div class="relative">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="min-w-0">
              <h1 class="font-pixel m-0 text-[1.8rem] leading-[1.02] tracking-tight sm:text-[2.5rem]">
                {greeting}
              </h1>
              <p class="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10.5px] text-base-content/45">
                <span class="h-1 w-1 rounded-full bg-accent" />
                <span>Tu academia de inglés técnico</span>
                <span class="text-base-content/25">·</span>
                <span class="font-mono font-medium text-base-content/60">{cefr}</span>
                <span class="text-base-content/25">·</span>
                <span>
                  Nv {xpLevel} {levelLabel}
                </span>
              </p>
            </div>
            {state.settings.onboarded ? (
              <Mascot
                mood="idle"
                size="md"
                lines={[tAction(stage, 'mascotHello'), tAction(stage, 'mascotHello2')]}
              />
            ) : null}
          </div>

          <div class="mt-4 border-l-2 border-accent/30 pl-3.5 sm:mt-5 sm:pl-4">
            <div class="max-w-2xl">
              <div class="flex flex-wrap items-center gap-2">
                <span class="mono-label text-accent">{t(stage, 'nextUp')}</span>
                <span class="rounded-full bg-base-300/70 px-2 py-0.5 font-mono text-[9px] font-medium text-base-content/55">
                  {nextSession.module.code} · {nextSession.step}
                </span>
              </div>
              <h2 class="mt-2 text-balance text-[1.2rem] font-semibold leading-snug tracking-tight text-base-content/95 sm:text-[1.6rem]">
                {nextSession.title}
              </h2>
              <p class="mt-1.5 hidden max-w-xl text-[13px] leading-6 text-base-content/55 sm:block">
                {nextSession.summary}
              </p>
              <div class="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-base-content/55">
                <span class="flex items-center gap-1">
                  <Clock class="h-3.5 w-3.5 text-base-content/40" />
                  {nextSession.minutes} {t(stage, 'minutes')}
                </span>
                <span class="flex items-center gap-1">
                  <Layers class="h-3.5 w-3.5 text-base-content/40" />
                  {nextSession.exerciseCount} {t(stage, 'exercises')}
                </span>
                <span class="rounded-full bg-base-100/80 px-2 py-0.5 font-mono text-[9px] font-semibold text-base-content/65">
                  {nextSession.cefr}
                </span>
              </div>

              <div class="mt-4 space-y-1">
                {today.steps.map((step, index) => {
                  const Icon =
                    step.kind === 'review' ? RotateCcw : step.kind === 'weak' ? Target : Play
                  const primary = index === 0
                  const done = todayDone.includes(step.id)
                  return (
                    <div
                      key={step.id}
                      class={`flex items-center gap-1 rounded-xl transition ${
                        primary ? 'bg-accent/10 ring-1 ring-accent/20' : ''
                      } ${done ? 'opacity-55' : ''}`}
                    >
                      <a
                        href={route(step.href)}
                        class="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 px-2.5"
                      >
                        <span
                          class={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                            primary
                              ? 'bg-accent text-accent-content'
                              : 'bg-base-100 text-base-content/45'
                          }`}
                        >
                          <Icon class="h-3.5 w-3.5" />
                        </span>
                        <span class="min-w-0 flex-1">
                          <span
                            class={`block truncate text-[12.5px] ${
                              done ? 'line-through' : ''
                            } ${primary ? 'font-medium text-base-content' : 'text-base-content/75'}`}
                          >
                            {step.title}
                          </span>
                          <span class="block truncate text-[10px] text-base-content/40">
                            {step.detail}
                          </span>
                        </span>
                        <span class="shrink-0 font-mono text-[9px] text-base-content/30">
                          {step.minutes}m
                        </span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setTodayDone(toggleTodayPlanStep(step.id))}
                        aria-pressed={done}
                        aria-label={`${done ? 'Desmarcar' : 'Marcar'} ${step.title} como ${done ? 'pendiente' : 'hecho'}`}
                        class={`mr-1.5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition ${
                          done
                            ? 'bg-accent text-accent-content'
                            : 'bg-base-100 text-base-content/30 hover:text-base-content/60'
                        }`}
                      >
                        <Check class="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )
                })}
                <p class="flex flex-wrap items-center gap-x-2 gap-y-0.5 px-1 pt-0.5 font-mono text-[9px] text-base-content/30">
                  <span>
                    Hoy {today.done.exercises}/{today.done.target} ejercicios ·{' '}
                    {today.steps.filter((step) => todayDone.includes(step.id)).length}/
                    {today.steps.length} pasos · ~{today.minutes} min
                  </span>
                  <a
                    href={route('/standup')}
                    class="font-sans font-medium text-accent/70 transition hover:text-accent"
                  >
                    Standup en voz alta →
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div class="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div class="min-w-0">
          {/* Nivel visible y navegable también en móvil (la barra lateral es un cajón). */}
          <div
            class="flex items-center gap-1 rounded-xl bg-base-200/60 p-1"
            role="group"
            aria-label="Nivel"
          >
            {levelTabs.map((info) => {
              const active = info.level === selectedLevel
              return (
                <button
                  key={info.level}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectLevel(info.level)}
                  class={`flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-medium transition ${
                    active
                      ? 'bg-base-100 text-base-content shadow-sm'
                      : 'text-base-content/50 hover:text-base-content/75'
                  }`}
                >
                  {info.complete ? (
                    <CheckCircle2 class="h-3 w-3 text-accent" aria-hidden="true" />
                  ) : null}
                  <span>{info.label}</span>
                  <span
                    class={`font-mono text-[9px] ${active ? 'text-accent' : 'text-base-content/35'}`}
                  >
                    {info.pct}%
                  </span>
                </button>
              )
            })}
          </div>

          <div key={selectedLevel} class="animate-fade-in">
            <Roadmap modules={modules} nextSessionId={nextSession.id} level={selectedLevel} />
          </div>
        </div>

        <aside class="space-y-3 lg:sticky lg:top-20">
          <section class="rounded-3xl bg-base-200/40 p-3.5 sm:p-5">
            {/* Métricas clave, planas y sin duplicados */}
            <div class="grid grid-cols-2 gap-x-4 gap-y-3.5">
              <Metric
                icon={Flame}
                label={t(stage, 'streak')}
                value={`${state.streak.current}`}
                detail={`${t(stage, 'days')} · récord ${state.streak.longest}`}
              />
              <Metric
                icon={Zap}
                label="XP · Nivel"
                value={`${state.xp}`}
                detail={`Nivel ${xpLevel} (${levelLabel}) · ${intoLevel}/150`}
              />
              <Metric
                icon={Layers}
                label="Progreso total"
                value={`${pct}%`}
                detail={`${doneExercises}/${totalExercises} ejercicios`}
              />
              <Metric
                icon={BarChart3}
                label="Precisión"
                value={`${accuracy}%`}
                detail={`${weakRate}% a reforzar · ${review.weak} débiles`}
              />
            </div>

            {retention.due > 0 && (
              <p class="hint-text mt-3 font-mono">
                Retención: {retention.rate}% · {retention.due} pruebas pendientes.
              </p>
            )}

            <div class="mt-3 rounded-2xl bg-base-100/40 p-3">
              <div class="flex items-center justify-between gap-2">
                <span class="flex items-center gap-1.5 text-[10px] font-medium text-base-content/50">
                  <MessagesSquare class="h-3.5 w-3.5 text-accent/70" /> Entrevista
                </span>
                <span class="font-mono text-[10px] font-medium text-accent">
                  {readiness.score}%
                </span>
              </div>
              <div class="mt-2 h-1 overflow-hidden rounded-full bg-base-content/10">
                <div
                  class="h-full rounded-full bg-accent"
                  style={{ width: `${readiness.score}%` }}
                />
              </div>
              <p class="mt-1.5 text-[9.5px] leading-relaxed text-base-content/40">
                {readiness.sessionsDone}/{readiness.sessionsTotal} sesiones · retención{' '}
                {readiness.retentionRate}% ·{' '}
                {readiness.band === 'listo'
                  ? 'listo para probar'
                  : readiness.band === 'calentando'
                    ? 'calentando'
                    : 'empezando'}
              </p>
              <a
                href={route('/interview')}
                class="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-accent/85 transition hover:text-accent"
              >
                Hacer simulacro <ChevronRight class="h-3 w-3" />
              </a>
            </div>

            <div class="mt-4 divide-y divide-base-content/[0.06] overflow-hidden rounded-2xl bg-base-100/40">
              <Disclosure
                icon={Calendar}
                title="Metas y hábitos"
                summary={
                  plan
                    ? `Hoy ${consistency.todayExercises}/${plan.dailyExercises} · Semana ${consistency.weekSessions}/${plan.weeklySessions}`
                    : 'Sin plan configurado'
                }
                open={showHabits}
                onToggle={() => setShowHabits((value) => !value)}
              >
                {plan ? (
                  <div class="space-y-3">
                    <div class="grid gap-3">
                      <MiniGoal
                        title="Hoy"
                        value={`${consistency.todayExercises}/${plan.dailyExercises}`}
                        sub="ejercicios"
                        pct={Math.round(
                          (consistency.todayExercises / Math.max(plan.dailyExercises, 1)) * 100,
                        )}
                        extra={`${plan.dailyMinutes} min/día`}
                      />
                      <MiniGoal
                        title="Semana"
                        value={`${consistency.weekSessions}/${plan.weeklySessions}`}
                        sub="sesiones"
                        pct={Math.round(
                          (consistency.weekSessions / Math.max(plan.weeklySessions, 1)) * 100,
                        )}
                        extra={`${consistency.weekExercises}/${plan.weeklyExercises} ej · ${consistency.activeDaysThisWeek} días`}
                      />
                      <MiniGoal
                        title="Mes"
                        value={`${consistency.monthSessions}/${plan.monthlySessions}`}
                        sub="sesiones"
                        pct={Math.round(
                          (consistency.monthSessions / Math.max(plan.monthlySessions, 1)) * 100,
                        )}
                        extra={`${consistency.monthExercises}/${plan.monthlyExercises} ej · ${consistency.activeDaysThisMonth} días`}
                      />
                    </div>
                    <div class="space-y-1">
                      {consistencyTips.map((tip, i) => (
                        <p
                          key={i}
                          class="flex items-start gap-2 text-[11.5px] leading-relaxed text-base-content/55"
                        >
                          <CheckCircle2 class="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent/70" />
                          {tip}
                        </p>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p class="text-[12px] text-base-content/50">
                    Aún no tienes un plan personalizado.{' '}
                    <a
                      href={route('/settings')}
                      class="font-medium text-accent transition hover:underline"
                    >
                      Configurar plan
                    </a>
                  </p>
                )}
              </Disclosure>

              <Disclosure
                icon={Lightbulb}
                title="Recomendaciones y patrones"
                summary={
                  recommendations[0]
                    ? `${recommendations[0].title}${recommendations.length > 1 ? ` · +${recommendations.length - 1}` : ''}`
                    : 'Sin pendientes'
                }
                open={showPatterns}
                onToggle={() => setShowPatterns((value) => !value)}
              >
                <div class="space-y-2.5">
                  <p class="text-[11px] text-base-content/50">
                    Precisión{' '}
                    <span class="font-mono font-medium text-base-content/75">{accuracy}%</span> ·{' '}
                    <span class="font-mono font-medium text-base-content/75">{review.weak}</span> a
                    reforzar ·{' '}
                    <span class="font-mono font-medium text-base-content/75">{review.due}</span> SRS
                    · <span class="font-mono font-medium text-base-content/75">{duePhrases}</span>{' '}
                    frases
                    {hardPhraseCount > 0 ? ` · ${hardPhraseCount} difíciles` : ''}
                  </p>

                  {errorPatterns.length > 0 && (
                    <div class="flex flex-wrap gap-1.5">
                      {errorPatterns.map((pattern) => (
                        <span
                          key={pattern.skill}
                          class="inline-flex items-center gap-1.5 rounded-full bg-error/8 px-2.5 py-1 text-[10px] text-error/80"
                        >
                          {pattern.label}
                          <span class="font-mono font-medium">{pattern.count}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  <div class="space-y-0.5">
                    {recommendations.map((rec) => (
                      <a
                        key={rec.title}
                        href={route(rec.href)}
                        class="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[11.5px] text-base-content/65 transition hover:bg-base-100 hover:text-base-content"
                      >
                        <span class="min-w-0 truncate">{rec.title}</span>
                        <ArrowUpRight
                          class={`h-3.5 w-3.5 shrink-0 ${rec.tone === 'accent' ? 'text-accent' : rec.tone === 'warn' ? 'text-warning' : 'text-base-content/40'}`}
                        />
                      </a>
                    ))}
                  </div>
                </div>
              </Disclosure>

              <a
                href={route('/achievements')}
                class="group flex items-center gap-2.5 px-3.5 py-3 transition hover:bg-base-100/50"
              >
                <Trophy class="h-4 w-4 shrink-0 text-base-content/45" />
                <span class="flex-1 text-[12px] font-medium">{t(stage, 'achievements')}</span>
                <span class="text-[10px] text-base-content/40">
                  {unlockedAchievements} {tAction(stage, 'of')} {totalAchievements}{' '}
                  {tAction(stage, 'unlocked')}
                </span>
                <ChevronRight class="h-3.5 w-3.5 text-base-content/25 transition group-hover:translate-x-0.5 group-hover:text-base-content/50" />
              </a>

              <a
                href={route(
                  levelCertificateReady ? `/certificate?level=${selectedLevel}` : '/slang',
                )}
                class="group flex items-center gap-2.5 px-3.5 py-3 transition hover:bg-base-100/50"
              >
                {levelCertificateReady ? (
                  <Award class="h-4 w-4 shrink-0 text-accent" />
                ) : (
                  <Sparkles class="h-4 w-4 shrink-0 text-accent" />
                )}
                <span class="flex-1 text-[12px] font-medium">
                  {levelCertificateReady
                    ? `${tAction(stage, 'certificateLevel')} ${selectedLevel}`
                    : tAction(stage, 'slangTitle')}
                </span>
                <span class="hidden text-[10px] text-base-content/40 sm:inline">
                  {levelCertificateReady
                    ? tAction(stage, 'levelReady')
                    : tAction(stage, 'slangBody')}
                </span>
                <ChevronRight class="h-3.5 w-3.5 text-base-content/25 transition group-hover:translate-x-0.5 group-hover:text-base-content/50" />
              </a>

              <a
                href={route('/progress')}
                class="group flex items-center gap-2.5 px-3.5 py-3 transition hover:bg-base-100/50"
              >
                <BarChart3 class="h-4 w-4 shrink-0 text-base-content/45" />
                <span class="flex-1 text-[12px] font-medium">Ver progreso completo</span>
                <ChevronRight class="h-3.5 w-3.5 text-base-content/25 transition group-hover:translate-x-0.5 group-hover:text-base-content/50" />
              </a>
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}

function Metric({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: ComponentType<{ class?: string }>
  label: string
  value: string
  detail: string
}) {
  return (
    <div class="min-w-0">
      <div class="flex items-center gap-1.5">
        <Icon class="h-3.5 w-3.5 shrink-0 text-base-content/35" />
        <span class="truncate text-[10px] font-medium tracking-[0.03em] text-base-content/45">
          {label}
        </span>
      </div>
      <p class="mt-1 font-mono text-[1.25rem] font-semibold leading-none tracking-tight text-base-content/90">
        {value}
      </p>
      <p class="mt-1 hidden truncate text-[10px] text-base-content/40 sm:block">{detail}</p>
    </div>
  )
}

function Disclosure({
  icon: Icon,
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  icon: ComponentType<{ class?: string }>
  title: string
  summary: string
  open: boolean
  onToggle: () => void
  children: ComponentChildren
}) {
  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        class="flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left transition hover:bg-base-100/50"
      >
        <span class="flex min-w-0 items-center gap-2 text-[12px] font-medium">
          <Icon class="h-4 w-4 shrink-0 text-accent/80" />
          {title}
        </span>
        <span class="flex min-w-0 items-center gap-2">
          <span class="hidden truncate text-[10px] text-base-content/40 sm:inline">{summary}</span>
          <ChevronDown
            class={`h-3.5 w-3.5 shrink-0 text-base-content/35 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>
      <div
        class={`grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div class="overflow-hidden">
          <div class="px-3.5 pb-3.5">{children}</div>
        </div>
      </div>
    </>
  )
}

function MiniGoal({
  title,
  value,
  sub,
  pct,
  extra,
}: {
  title: string
  value: string
  sub: string
  pct: number
  extra: string
}) {
  return (
    <div class="min-w-0">
      <div class="flex items-baseline justify-between gap-2">
        <span class="text-[10px] text-base-content/45">{title}</span>
        <span class="font-mono text-[11px] font-medium">
          {value} <span class="text-[9px] font-normal text-base-content/40">{sub}</span>
        </span>
      </div>
      <div class="mt-1.5 h-1 overflow-hidden rounded-full bg-base-content/10">
        <div
          class="h-full rounded-full bg-accent"
          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
        />
      </div>
      <p class="mt-1 truncate text-[9px] text-base-content/35">{extra}</p>
    </div>
  )
}
