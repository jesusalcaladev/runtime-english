import {
  Award,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Layers,
  Play,
  Sparkles,
} from 'lucide-preact'
import { useState } from 'preact/hooks'
import type { NavModule, NavSession } from '../../data/curriculum'
import { CERTIFICATE_LEVELS, isLevelComplete, isLevelUnlocked } from '../../lib/certificateLevels'
import { getUiStage, tAction } from '../../lib/i18n'
import { getMasteredSessionIds } from '../../lib/mastery'
import { route } from '../../lib/routes'
import type { Level } from '../../lib/types'
import { useProgress } from '../../lib/useProgress'

interface Props {
  modules: NavModule[]
  nextSessionId: string
  level: Level
}

type Stage = ReturnType<typeof getUiStage>

function SessionRow({
  session,
  nextSessionId,
  completedSessions,
  masteredIds,
  stage,
}: {
  session: NavSession
  nextSessionId: string
  completedSessions: Record<string, number>
  masteredIds: Set<string>
  stage: Stage
}) {
  const complete = Boolean(completedSessions[session.id])
  const mastered = masteredIds.has(session.id)
  const isNext = session.id === nextSessionId && !complete

  return (
    <a
      href={route(`/session/${session.slug}`)}
      className={`group flex items-center gap-2.5 rounded-lg px-2 py-2 transition ${
        isNext ? 'bg-accent/[0.07]' : 'hover:bg-base-100/60'
      }`}
    >
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-medium ${
          complete
            ? 'bg-accent/15 text-accent'
            : isNext
              ? 'bg-accent text-accent-content'
              : 'bg-base-100 text-base-content/35'
        }`}
      >
        {complete ? (
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
        ) : isNext ? (
          <Play className="h-3 w-3 fill-current" />
        ) : (
          <span className="h-1 w-1 rounded-full bg-current" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <span
            className={`block truncate text-[12.5px] font-medium ${
              complete
                ? 'text-base-content/45'
                : 'text-base-content/85 group-hover:text-base-content'
            }`}
          >
            {session.title}
          </span>
          {isNext && (
            <span className="rounded-full bg-accent/10 px-1.5 py-0.5 text-[9px] font-medium text-accent">
              {tAction(stage, 'continueHere')}
            </span>
          )}
          {mastered && (
            <span
              className="inline-flex items-center gap-0.5 rounded-full bg-success/12 px-1.5 py-0.5 text-[9px] font-medium text-success"
              title={tAction(stage, 'masteryProgress')}
            >
              <Check className="h-2.5 w-2.5" /> {tAction(stage, 'masteredBadge')}
            </span>
          )}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-base-content/35">
          <span className="font-mono">{session.cefr}</span>
          <span className="flex items-center gap-0.5">
            <Clock className="h-2.5 w-2.5" />
            {session.minutes} {tAction(stage, 'minutes')}
          </span>
          <span className="flex items-center gap-0.5">
            <Layers className="h-2.5 w-2.5" />
            {session.exerciseCount} {stage === 'es' ? 'ej.' : 'ex.'}
          </span>
          <span className="hidden truncate font-mono text-base-content/30 sm:inline">
            {session.step}
          </span>
        </span>
      </span>

      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-base-content/20 transition group-hover:translate-x-0.5 group-hover:text-base-content/45" />
    </a>
  )
}

function ModuleRow({
  module,
  nextSessionId,
  completedSessions,
  masteredIds,
  stage,
}: {
  module: NavModule
  nextSessionId: string
  completedSessions: Record<string, number>
  masteredIds: Set<string>
  stage: Stage
}) {
  const done = module.sessions.filter((session) => completedSessions[session.id]).length
  const modulePct = Math.round((done / Math.max(module.sessions.length, 1)) * 100)
  const [open, setOpen] = useState(() =>
    module.sessions.some((session) => session.id === nextSessionId),
  )

  return (
    <div>
      <div className="flex items-center gap-2 py-1.5">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={`${open ? 'Ocultar' : 'Mostrar'} lecciones de ${module.shortTitle}`}
          class="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg px-1 py-1 text-left transition hover:bg-base-100/50"
        >
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-base-content/30 transition-transform ${open ? 'rotate-180' : ''}`}
          />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-[12.5px] font-medium text-base-content/80">
                {module.shortTitle}
              </span>
              {module.featured && <Sparkles className="h-3 w-3 shrink-0 text-accent" />}
            </span>
            <span className="mt-0.5 block text-[10px] text-base-content/35">
              {module.code} · {done}/{module.sessions.length}
            </span>
          </span>
          <span className="flex w-14 shrink-0 items-center gap-1.5">
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-base-content/[0.07]">
              <span
                className="block h-full rounded-full bg-accent/70 transition-all duration-500"
                style={{ width: `${modulePct}%` }}
              />
            </span>
            <span className="w-7 text-right font-mono text-[9px] text-base-content/40">
              {modulePct}%
            </span>
          </span>
        </button>
      </div>

      {open && (
        <div className="mb-1.5 ml-5 animate-fade-in space-y-px border-l border-base-content/[0.06] pl-2">
          {module.sessions.map((session) => (
            <SessionRow
              key={session.id}
              session={session}
              nextSessionId={nextSessionId}
              completedSessions={completedSessions}
              masteredIds={masteredIds}
              stage={stage}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function Roadmap({ modules, nextSessionId, level }: Props) {
  const state = useProgress()
  const stage = getUiStage(state)
  const masteredIds = new Set(getMasteredSessionIds(state))

  const groups = CERTIFICATE_LEVELS.map((info) => ({
    id: info.i18nKey,
    title:
      info.i18nKey === 'a1'
        ? tAction(stage, 'foundations')
        : info.i18nKey === 'b1'
          ? tAction(stage, 'production')
          : tAction(stage, 'mastery'),
    level: info.level,
    modules: modules.filter((module) => module.level === info.level),
  }))

  const visibleGroups = groups.filter((group) => group.level === level)
  const levelSessions = visibleGroups.flatMap((group) =>
    group.modules.flatMap((module) => module.sessions),
  )
  const levelDone = levelSessions.filter((session) => state.completedSessions[session.id]).length
  const levelPct = Math.round((levelDone / Math.max(levelSessions.length, 1)) * 100)

  return (
    <section id="roadmap" className="mt-4 scroll-mt-20">
      <div className="rounded-3xl bg-base-200/40 p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mono-label text-base-content/55">{tAction(stage, 'route')}</p>
            <h2 className="section-heading mt-1.5 text-[1.8rem] leading-tight sm:text-[2.1rem]">
              {tAction(stage, 'sessions')} · {level}
            </h2>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-xl font-semibold leading-none tracking-tight text-base-content/90">
              {levelPct}%
            </span>
            <span className="text-[11px] text-base-content/50">
              {levelDone}/{levelSessions.length} {tAction(stage, 'pathDone')}
            </span>
          </div>
        </div>

        <div className="mt-3 h-1 overflow-hidden rounded-full bg-base-content/[0.07]">
          <div
            className="h-full rounded-full bg-accent transition-all duration-500"
            style={{ width: `${levelPct}%` }}
          />
        </div>

        <div className="divide-y divide-base-content/[0.06]">
          {visibleGroups.map((group) => {
            const sessions = group.modules.flatMap((module) => module.sessions)
            const done = sessions.filter((session) => state.completedSessions[session.id]).length
            const pct = Math.round((done / Math.max(sessions.length, 1)) * 100)
            const complete = isLevelComplete(group.level, state)
            return (
              <div key={group.id} className="py-4 first:pt-3 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <h3 className="font-pixel text-[1.35rem] leading-none tracking-tight text-base-content/90">
                      {group.title}
                    </h3>
                    <span className="text-[11px] text-base-content/45">
                      {done}/{sessions.length} · {pct}%
                    </span>
                  </div>
                  {isLevelUnlocked(group.level, state) ? (
                    <a
                      href={route(`/certificate?level=${group.level}`)}
                      class="inline-flex items-center gap-1 text-[11px] font-medium text-accent transition hover:underline"
                    >
                      <Award class="h-3.5 w-3.5" />
                      {complete
                        ? tAction(stage, 'certificateLevel')
                        : tAction(stage, 'yourProgress')}
                    </a>
                  ) : (
                    <span aria-disabled="true" class="text-[11px] text-base-content/35">
                      {tAction(stage, 'certificateLockedLevel')}
                    </span>
                  )}
                </div>

                <div className="mt-1">
                  {group.modules.map((module) => (
                    <ModuleRow
                      key={module.id}
                      module={module}
                      nextSessionId={nextSessionId}
                      completedSessions={state.completedSessions}
                      masteredIds={masteredIds}
                      stage={stage}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
