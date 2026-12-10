import { ArrowRight, Mic, Route, Sparkles } from 'lucide-preact'
import type { NavModule } from '../../data/curriculum'
import { CERTIFICATE_LEVELS, getLevelStats } from '../../lib/certificateLevels'
import { useProgress } from '../../lib/useProgress'
import OnboardingCard from './OnboardingCard'

interface Props {
  modules: NavModule[]
  totalExercises: number
  totalAchievements: number
}

const LEVEL_TITLES: Record<string, string> = {
  'A1-A2': 'Fundamentos',
  'B1-B2': 'Producción',
  'C1-C2': 'Maestría',
}

const STEPS = [
  {
    icon: Sparkles,
    title: 'Ubica tu nivel',
    body: 'Cuatro preguntas y un diagnóstico honesto de tu inglés técnico.',
  },
  {
    icon: Route,
    title: 'Recibe tu plan',
    body: 'Metas diarias y semanales según tu objetivo y tu tiempo.',
  },
  {
    icon: Mic,
    title: 'Practica hablando',
    body: 'Ejercicios, diálogos y micrófono con corrección al momento.',
  },
]

export default function AcademyLanding({ modules, totalExercises, totalAchievements }: Props) {
  const state = useProgress()
  const totalSessions = modules.reduce((sum, module) => sum + module.sessions.length, 0)

  const levelCards = CERTIFICATE_LEVELS.map((info) => {
    const levelModules = modules.filter((module) => module.level === info.level)
    const sessions = levelModules.reduce((sum, module) => sum + module.sessions.length, 0)
    const stats = getLevelStats(info.level, state)
    const pct = stats.sessions === 0 ? 0 : Math.round((stats.doneSessions / stats.sessions) * 100)
    return { level: info.level, modules: levelModules.length, sessions, pct }
  })

  return (
    <div class="animate-fade-up">
      <section class="relative overflow-hidden rounded-[28px] bg-base-200 px-5 py-10 sm:px-10 sm:py-14">
        <div class="dot-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div class="relative max-w-3xl">
          <p class="mono-label flex items-center gap-2 text-accent">
            <span class="h-1 w-1 rounded-full bg-accent" />
            RuntimeEnglish Academy
          </p>
          <h1 class="font-pixel mt-3 text-balance text-[2.2rem] leading-[0.98] tracking-tight sm:text-[3.6rem]">
            El inglés que tu carrera ya usa.
          </h1>
          <p class="mt-4 max-w-xl text-[13px] leading-6 text-base-content/55 sm:text-[15px] sm:leading-7">
            Inglés técnico para developers: sesiones cortas, ejercicios reales y voz que responde al
            instante, en web y móvil.
          </p>
          <div class="mt-6 flex flex-col gap-2 sm:flex-row">
            <a href="#onboarding" class="btn btn-primary h-11 gap-2 rounded-xl px-5 text-[13px]">
              Empezar mi ruta <ArrowRight class="h-4 w-4" />
            </a>
            <a
              href="#ruta"
              class="btn btn-ghost h-11 gap-2 rounded-xl bg-base-100/70 px-5 text-[13px]"
            >
              Ver la ruta
            </a>
          </div>
          <p class="mt-3 text-[10.5px] text-base-content/40">
            Sin registro obligatorio · tu progreso vive en este navegador (y se puede sincronizar).
          </p>
        </div>
      </section>

      <section class="mt-3 grid gap-px overflow-hidden rounded-2xl bg-base-content/[0.06] sm:grid-cols-3">
        {STEPS.map((step, index) => (
          <div key={step.title} class="bg-base-100 px-4 py-5 sm:bg-base-200/40">
            <div class="flex items-center justify-between">
              <step.icon class="h-4 w-4 text-accent/80" />
              <span class="font-mono text-[10px] text-base-content/30">0{index + 1}</span>
            </div>
            <p class="mt-2.5 text-[13px] font-medium">{step.title}</p>
            <p class="mt-1 text-[11.5px] leading-relaxed text-base-content/50">{step.body}</p>
          </div>
        ))}
      </section>

      <section id="ruta" class="mt-3 scroll-mt-20 rounded-2xl bg-base-200/50 p-4 sm:p-6">
        <div class="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p class="mono-label">La ruta</p>
            <h2 class="font-pixel mt-1 text-[1.55rem] leading-tight sm:text-[1.9rem]">
              Tres niveles, un solo camino
            </h2>
          </div>
          <span class="text-[11px] text-base-content/40">
            {totalSessions} sesiones · {totalExercises} ejercicios
          </span>
        </div>
        <div class="mt-4 grid gap-2 sm:grid-cols-3">
          {levelCards.map((info, index) => (
            <div
              key={info.level}
              class={`rounded-xl px-3.5 py-3.5 ${index === 0 ? 'bg-base-100' : 'bg-base-100/50'}`}
            >
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-[11px] font-semibold text-base-content/75">
                  {info.level}
                </span>
                <span class="font-mono text-[9px] text-base-content/35">{info.pct}%</span>
              </div>
              <p class="mt-1.5 text-[12px] font-medium">{LEVEL_TITLES[info.level]}</p>
              <p class="mt-0.5 text-[10px] text-base-content/40">
                {info.modules} módulos · {info.sessions} sesiones
              </p>
              <div class="mt-2.5 h-1 overflow-hidden rounded-full bg-base-content/[0.07]">
                <div class="h-full rounded-full bg-accent/70" style={{ width: `${info.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section class="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-2xl bg-base-content/[0.06]">
        {[
          { value: totalSessions, label: 'sesiones' },
          { value: totalExercises, label: 'ejercicios' },
          { value: totalAchievements, label: 'logros' },
        ].map((stat) => (
          <div key={stat.label} class="bg-base-200/40 px-3 py-4 text-center">
            <p class="font-mono text-lg font-semibold leading-none sm:text-xl">{stat.value}</p>
            <p class="mt-1 text-[9.5px] uppercase tracking-wide text-base-content/35">
              {stat.label}
            </p>
          </div>
        ))}
      </section>

      <div id="onboarding" class="mt-3 scroll-mt-24">
        <OnboardingCard compact />
      </div>
    </div>
  )
}
