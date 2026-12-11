import { Award, BarChart3, Brain, CalendarDays, Flame, Mic, Target, Zap } from 'lucide-preact'
import type { ComponentChildren } from 'preact'
import { useMemo } from 'preact/hooks'
import { CERTIFICATE_LEVELS, getLevelStats, isLevelComplete } from '../../lib/certificateLevels'
import {
  getInterviewReadiness,
  getRetentionStats,
  getSkillProfile,
  getUnifiedReviewQueue,
  type SkillProfileItem,
} from '../../lib/learning'
import { type ProgressState, todayKey } from '../../lib/progress'
import { route } from '../../lib/routes'
import { useProgress } from '../../lib/useProgress'

const DAY_MS = 86_400_000

const RETENTION_LABELS: Record<number, string> = {
  1: '24 h',
  3: '72 h',
  7: '7 días',
  21: '21 días',
}

function Panel({
  title,
  icon: Icon,
  children,
  action,
}: {
  title: string
  icon: typeof Brain
  children: ComponentChildren
  action?: ComponentChildren
}) {
  return (
    <section class="rounded-2xl bg-base-200/50 p-4">
      <div class="flex items-center justify-between gap-2">
        <p class="flex items-center gap-1.5 text-[11px] font-medium text-base-content/55">
          <Icon class="h-3.5 w-3.5 text-accent/70" /> {title}
        </p>
        {action}
      </div>
      <div class="mt-3">{children}</div>
    </section>
  )
}

function SkillRadar({ profile }: { profile: SkillProfileItem[] }) {
  const axes = useMemo(() => [...profile].sort((a, b) => b.seen - a.seen).slice(0, 6), [profile])
  if (axes.length < 3) {
    return (
      <p class="text-[11.5px] leading-relaxed text-base-content/40">
        Completa algunos ejercicios y aquí verás tu mapa de habilidades.
      </p>
    )
  }

  const center = 110
  const radius = 74
  const point = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / axes.length - Math.PI / 2
    return [center + Math.cos(angle) * radius * value, center + Math.sin(angle) * radius * value]
  }
  const polygon = (value: number) => axes.map((_, index) => point(index, value).join(',')).join(' ')
  const valuePolygon = axes
    .map((axis, index) => point(index, Math.max(0.08, axis.accuracy / 100)).join(','))
    .join(' ')

  return (
    <svg
      viewBox="0 0 220 220"
      class="mx-auto w-full max-w-[260px]"
      role="img"
      aria-label="Mapa de habilidades"
    >
      {[0.25, 0.5, 0.75, 1].map((ring) => (
        <polygon
          key={ring}
          points={polygon(ring)}
          fill="none"
          stroke="currentColor"
          stroke-width="0.6"
          class="text-base-content/10"
        />
      ))}
      {axes.map((_, index) => {
        const [x, y] = point(index, 1)
        return (
          <line
            key={index}
            x1={center}
            y1={center}
            x2={x}
            y2={y}
            stroke="currentColor"
            stroke-width="0.6"
            class="text-base-content/10"
          />
        )
      })}
      <polygon
        points={valuePolygon}
        fill="color-mix(in oklab, var(--color-accent) 18%, transparent)"
        stroke="var(--color-accent)"
        stroke-width="1.5"
      />
      {axes.map((axis, index) => {
        const [x, y] = point(index, 1.18)
        return (
          <text
            key={axis.skill}
            x={x}
            y={y}
            text-anchor={x > center + 6 ? 'start' : x < center - 6 ? 'end' : 'middle'}
            dominant-baseline="middle"
            class="fill-base-content/55"
            style="font-size: 8px"
          >
            {axis.label.length > 14 ? `${axis.label.slice(0, 13)}…` : axis.label}
          </text>
        )
      })}
    </svg>
  )
}

function ActivityBars({ state, now }: { state: ProgressState; now: number }) {
  const days = useMemo(() => {
    const counts = new Map<string, number>()
    for (const ts of [
      ...Object.values(state.completedExercises),
      ...Object.values(state.completedSessions),
    ]) {
      if (typeof ts !== 'number') continue
      const key = todayKey(new Date(ts))
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return Array.from({ length: 14 }, (_, index) => {
      const date = new Date(now - (13 - index) * DAY_MS)
      return {
        key: todayKey(date),
        label: date.toLocaleDateString('es-ES', { weekday: 'narrow' }),
        count: counts.get(todayKey(date)) ?? 0,
      }
    })
  }, [state.completedExercises, state.completedSessions, now])
  const max = Math.max(1, ...days.map((day) => day.count))
  const total = days.reduce((sum, day) => sum + day.count, 0)

  return (
    <div>
      <div class="flex h-20 items-end gap-1">
        {days.map((day) => (
          <div key={day.key} class="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <div
              class={`w-full rounded-sm ${day.count > 0 ? 'bg-accent/70' : 'bg-base-content/[0.06]'}`}
              style={{ height: `${Math.max(4, (day.count / max) * 100)}%` }}
              title={`${day.key}: ${day.count}`}
            />
          </div>
        ))}
      </div>
      <div class="mt-1 flex gap-1">
        {days.map((day) => (
          <span key={day.key} class="flex-1 text-center font-mono text-[8px] text-base-content/25">
            {day.label}
          </span>
        ))}
      </div>
      <p class="mt-1.5 text-[10px] text-base-content/35">{total} actividades en 14 días</p>
    </div>
  )
}

export default function ProgressView() {
  const state = useProgress()
  const now = Date.now()
  const profile = getSkillProfile(state, now)
  const retention = getRetentionStats(state, now)
  const readiness = getInterviewReadiness(state, now)
  const due = getUnifiedReviewQueue(state, now, 50).length
  const speaking = state.speaking ?? []
  const doneSessions = Object.keys(state.completedSessions).length
  const doneExercises = Object.keys(state.completedExercises).length

  return (
    <div class="page-shell animate-fade-up space-y-4">
      <section class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p class="mono-label flex items-center gap-2">
            <BarChart3 class="h-3.5 w-3.5 text-accent" /> Academia
          </p>
          <h1 class="font-pixel mt-2 text-[1.9rem] leading-[1.05] tracking-tight sm:text-[2.6rem]">
            Tu progreso
          </h1>
          <p class="hint-text mt-1.5 max-w-xl">
            Habilidades, retención y preparación real, sin métricas de adorno.
          </p>
        </div>
        <a
          href={route('/practice?mode=focus')}
          class="btn btn-primary btn-sm h-10 gap-2 rounded-lg px-4"
        >
          <Target class="h-4 w-4" /> Entrenar mis fallos
        </a>
      </section>

      <section class="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-base-content/[0.06] sm:grid-cols-4">
        {[
          { icon: Flame, label: 'Racha', value: `${state.streak.current} días` },
          { icon: Zap, label: 'XP', value: `${state.xp}` },
          { icon: Brain, label: 'Sesiones', value: `${doneSessions}` },
          { icon: CalendarDays, label: 'Ejercicios', value: `${doneExercises}` },
        ].map((stat) => (
          <div key={stat.label} class="bg-base-200 px-3 py-3">
            <div class="flex items-center gap-1.5 text-[9.5px] text-base-content/40">
              <stat.icon class="h-3 w-3" /> {stat.label}
            </div>
            <p class="mt-1 font-mono text-[15px] font-semibold leading-none">{stat.value}</p>
          </div>
        ))}
      </section>

      <div class="grid gap-3 md:grid-cols-2">
        <Panel title="Mapa de habilidades" icon={Brain}>
          <SkillRadar profile={profile} />
        </Panel>

        <Panel
          title="Retención diferida"
          icon={CalendarDays}
          action={
            <span class="font-mono text-[9.5px] text-base-content/35">
              {retention.rate}% global
            </span>
          }
        >
          <div class="space-y-2">
            {[1, 3, 7, 21].map((offset) => {
              const bucket = retention.byOffset[offset as 1 | 3 | 7 | 21]
              const total = bucket.passed + bucket.failed
              return (
                <div key={offset} class="flex items-center gap-2">
                  <span class="w-11 shrink-0 font-mono text-[9.5px] text-base-content/40">
                    {RETENTION_LABELS[offset]}
                  </span>
                  <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-base-content/[0.07]">
                    <div
                      class="h-full rounded-full bg-accent/70"
                      style={{ width: `${bucket.rate}%` }}
                    />
                  </div>
                  <span class="w-14 shrink-0 text-right font-mono text-[9.5px] text-base-content/35">
                    {total === 0 ? '—' : `${bucket.rate}% (${total})`}
                  </span>
                </div>
              )
            })}
          </div>
          <p class="mt-2.5 text-[10px] leading-relaxed text-base-content/35">
            Recuerdos comprobados a los 24 h, 72 h, 7 y 21 días. Cada aprobado sube al siguiente
            escalón.
          </p>
        </Panel>

        <Panel title="Actividad · 14 días" icon={CalendarDays}>
          <ActivityBars state={state} now={now} />
        </Panel>

        <Panel title="Preparación de entrevista" icon={Mic}>
          <div class="flex items-baseline justify-between gap-2">
            <p class="font-mono text-2xl font-semibold leading-none text-accent">
              {readiness.score}
              <span class="text-sm font-normal text-base-content/35">/100</span>
            </p>
            <span class="rounded-full bg-accent/10 px-2 py-0.5 text-[9.5px] font-medium text-accent">
              {readiness.band === 'listo'
                ? 'listo para probar'
                : readiness.band === 'calentando'
                  ? 'calentando'
                  : 'empezando'}
            </span>
          </div>
          <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-base-content/[0.07]">
            <div class="h-full rounded-full bg-accent" style={{ width: `${readiness.score}%` }} />
          </div>
          <ul class="mt-2.5 space-y-1 text-[10.5px] text-base-content/45">
            <li>
              Ruta de entrevistas: {readiness.sessionsDone}/{readiness.sessionsTotal} sesiones
            </li>
            <li>Precisión media: {readiness.accuracy}%</li>
            <li>Retención: {readiness.retentionRate}%</li>
            {readiness.weakest && <li>Punto débil: {readiness.weakest.label}</li>}
          </ul>
          <div class="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-medium">
            <a href={route('/interview')} class="text-accent/90 hover:text-accent">
              Simulacro con rúbrica →
            </a>
            <a
              href={route('/practice?mode=interview')}
              class="text-base-content/45 hover:text-base-content/70"
            >
              Practicar ejercicios →
            </a>
          </div>
        </Panel>
      </div>

      <Panel
        title="Práctica oral"
        icon={Mic}
        action={
          <a
            href={route('/standup')}
            class="font-mono text-[9.5px] text-base-content/40 hover:text-base-content/70"
          >
            Practicar →
          </a>
        }
      >
        {speaking.length === 0 ? (
          <p class="text-[11.5px] leading-relaxed text-base-content/40">
            Aún no hay práctica oral registrada. Haz un simulacro de entrevista, revisa tu standup o
            explica una lección.
          </p>
        ) : (
          <div class="grid gap-2 sm:grid-cols-3">
            {[
              { kind: 'interview' as const, label: 'Entrevista', href: '/interview' },
              { kind: 'standup' as const, label: 'Standup', href: '/standup' },
              { kind: 'explain' as const, label: 'Explain-back', href: '/practice' },
            ].map((item) => {
              const events = speaking.filter((event) => event.kind === item.kind)
              const latest = events[0]
              const average = events.length
                ? Math.round(events.reduce((sum, event) => sum + event.score, 0) / events.length)
                : 0
              return (
                <a
                  key={item.kind}
                  href={route(item.href)}
                  class="rounded-xl bg-base-100/50 px-3 py-2.5 transition hover:bg-base-100"
                >
                  <div class="flex items-baseline justify-between gap-2">
                    <span class="text-[10.5px] font-medium text-base-content/55">{item.label}</span>
                    <span class="font-mono text-[10px] text-base-content/35">{events.length}×</span>
                  </div>
                  {latest ? (
                    <>
                      <p class="mt-1 font-mono text-lg font-semibold leading-none text-accent">
                        {latest.score}
                      </p>
                      <p class="mt-1 truncate text-[9.5px] text-base-content/35">
                        {item.kind === 'interview' && latest.wpm ? `${latest.wpm} ppm · ` : ''}
                        media {average} ·{' '}
                        {new Date(latest.at).toLocaleDateString('es-ES', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </p>
                    </>
                  ) : (
                    <p class="mt-2 text-[10px] text-base-content/30">Sin datos</p>
                  )}
                </a>
              )
            })}
          </div>
        )}

        {speaking.filter((event) => event.kind === 'interview').length > 1 && (
          <div class="mt-3 flex h-10 items-end gap-1">
            {[...speaking]
              .filter((event) => event.kind === 'interview')
              .slice(0, 8)
              .reverse()
              .map((event) => (
                <span
                  key={event.at}
                  class="flex-1 rounded-sm bg-accent/60"
                  style={{ height: `${Math.max(8, event.score)}%` }}
                  title={`${event.score}`}
                />
              ))}
          </div>
        )}
      </Panel>

      <Panel
        title="Niveles y certificados"
        icon={Award}
        action={
          <a
            href={route('/practice?mode=review')}
            class="font-mono text-[9.5px] text-base-content/40 hover:text-base-content/70"
          >
            {due} repasos vencidos →
          </a>
        }
      >
        <div class="divide-y divide-base-content/[0.06]">
          {CERTIFICATE_LEVELS.map((info) => {
            const stats = getLevelStats(info.level, state)
            const pct =
              stats.sessions === 0 ? 0 : Math.round((stats.doneSessions / stats.sessions) * 100)
            const complete = isLevelComplete(info.level, state)
            return (
              <a
                key={info.level}
                href={route(`/?level=${info.level}`)}
                class="flex items-center gap-3 py-2.5 transition hover:opacity-80"
              >
                <span class="w-14 shrink-0 font-mono text-[10.5px] font-semibold text-base-content/65">
                  {info.level}
                </span>
                <div class="h-1 flex-1 overflow-hidden rounded-full bg-base-content/[0.07]">
                  <div class="h-full rounded-full bg-accent/70" style={{ width: `${pct}%` }} />
                </div>
                <span class="w-20 shrink-0 text-right font-mono text-[9.5px] text-base-content/35">
                  {stats.doneSessions}/{stats.sessions}
                </span>
                <span
                  class={`w-16 shrink-0 text-right text-[9.5px] font-medium ${complete ? 'text-accent' : 'text-base-content/30'}`}
                >
                  {complete ? 'Certificado' : `${pct}%`}
                </span>
              </a>
            )
          })}
        </div>
      </Panel>
    </div>
  )
}
