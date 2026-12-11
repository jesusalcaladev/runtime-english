import {
  Award,
  BarChart3,
  BookOpen,
  BookText,
  ChevronRight,
  CirclePlay,
  Dumbbell,
  LayoutGrid,
  MessageSquare,
  Mic,
  Search,
  Settings,
  Sparkles,
  Trophy,
  X,
} from 'lucide-preact'
import { useEffect, useState } from 'preact/hooks'
import { CURRENT_APP_VERSION } from '../../data/changelog'
import { useSidebarNav } from '../../hooks/useSidebarNav'
import { CERTIFICATE_LEVELS, getLevelStats, isLevelComplete } from '../../lib/certificateLevels'
import { getUiStage, t, tAction } from '../../lib/i18n'
import { route } from '../../lib/routes'
import { useProgress } from '../../lib/useProgress'
import ProgressPill from '../dashboard/ProgressPill'
import LogoMark from '../ui/LogoMark'
import ThemeToggle from './ThemeToggle'

interface Props {
  a1SessionIds?: string[]
  b1SessionIds?: string[]
  totalSessions?: number
  totalExercises?: number
}

export default function SidebarNav({
  a1SessionIds = [],
  b1SessionIds = [],
  totalSessions = 0,
  totalExercises = 0,
}: Props) {
  const state = useProgress()
  const stage = getUiStage(state)
  const { open, setOpen, path, search } = useSidebarNav()

  const workspaceLinks = [
    { href: '/', label: t(stage, 'roadmap'), icon: LayoutGrid, group: 'main' as const },
    {
      href: '/practice',
      label: stage === 'en' ? 'Practice' : 'Práctica',
      icon: Dumbbell,
      group: 'main' as const,
    },
    {
      href: '/learn',
      label: stage === 'en' ? 'Learn on your own' : 'Aprende por tu cuenta',
      icon: CirclePlay,
      group: 'main' as const,
    },
    {
      href: '/dictionary',
      label: stage === 'en' ? 'Dictionary' : 'Diccionario',
      icon: BookText,
      group: 'main' as const,
    },
    {
      href: '/my-lessons',
      label: stage === 'en' ? 'My lessons' : 'Mis lecciones',
      icon: BookOpen,
      group: 'main' as const,
    },
    {
      href: '/placement',
      label: stage === 'en' ? 'Level test' : 'Test de nivel',
      icon: Sparkles,
      group: 'tools' as const,
    },
    {
      href: '/interview',
      label: stage === 'en' ? 'Interview drill' : 'Simulacro de entrevista',
      icon: Mic,
      group: 'tools' as const,
    },
    { href: '/slang', label: t(stage, 'slang'), icon: MessageSquare, group: 'tools' as const },
    {
      href: '/progress',
      label: stage === 'en' ? 'My progress' : 'Mi progreso',
      icon: BarChart3,
      group: 'progress' as const,
    },
    {
      href: '/certificate',
      label: stage === 'en' ? 'Certificate' : 'Certificado',
      icon: Award,
      group: 'progress' as const,
    },
    {
      href: '/achievements',
      label: t(stage, 'achievements'),
      icon: Trophy,
      group: 'progress' as const,
    },
  ]

  const renderLink = (href: string, label: string, Icon: typeof LayoutGrid) => {
    const routedHref = route(href)
    const active = href === '/' ? path === routedHref : path.startsWith(routedHref)
    return (
      <a
        href={routedHref}
        onClick={() => setOpen(false)}
        aria-current={active ? 'page' : undefined}
        class={`flex min-h-9 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] transition ${
          active
            ? 'bg-base-300/70 font-medium text-base-content'
            : 'text-base-content/55 hover:bg-base-300/40 hover:text-base-content'
        }`}
      >
        <Icon class={`h-4 w-4 shrink-0 ${active ? 'text-accent' : 'text-base-content/35'}`} />
        <span class="truncate">{label}</span>
        {active && <ChevronRight class="ml-auto h-3 w-3 text-base-content/30" />}
      </a>
    )
  }

  const onDashboard = path === '/' || path === '/index.html'
  const [levelParam, setLevelParam] = useState<string | null>(() =>
    new URLSearchParams(search).get('level'),
  )
  const fallbackLevel =
    CERTIFICATE_LEVELS.find(
      (entry) => entry.state === 'active' && !isLevelComplete(entry.level, state),
    )?.level ?? null
  const activeLevel = levelParam ?? fallbackLevel

  useEffect(() => {
    setLevelParam(new URLSearchParams(search).get('level'))
  }, [search])

  // The dashboard level switcher also changes the level: keep the sidebar in sync.
  useEffect(() => {
    const onSelect = (event: Event) => {
      const level = (event as CustomEvent<string>).detail
      if (level) setLevelParam(level)
    }
    window.addEventListener('runtimeenglish:select-level', onSelect)
    return () => window.removeEventListener('runtimeenglish:select-level', onSelect)
  }, [])

  function selectLevel(level: string) {
    setOpen(false)
    history.replaceState(null, '', route(`/?level=${level}`))
    setLevelParam(level)
    window.dispatchEvent(new CustomEvent('runtimeenglish:select-level', { detail: level }))
  }

  const groups = [
    { id: 'main', label: t(stage, 'workspace') },
    { id: 'tools', label: stage === 'en' ? 'Tools' : 'Herramientas' },
    { id: 'progress', label: t(stage, 'progress') },
  ] as const

  return (
    <>
      <div
        class={`fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <aside
        id="app-sidebar"
        aria-label={stage === 'en' ? 'Main navigation' : 'Navegación principal'}
        class={`fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-base-100 transition-transform duration-200 print:hidden lg:sticky lg:top-0 lg:h-dvh lg:w-[252px] lg:translate-x-0 lg:bg-transparent ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div class="flex min-h-0 flex-1 flex-col">
          <div class="flex items-center justify-between gap-2 px-4 pb-2.5 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] lg:pt-5">
            <a
              href={route('/')}
              onClick={() => setOpen(false)}
              class="group flex min-h-10 min-w-0 select-none items-center gap-2"
              aria-label="RuntimeEnglish — inicio"
            >
              <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-base-content text-base-100 transition group-hover:opacity-80">
                <LogoMark size={20} />
              </span>
              <span class="flex min-w-0 items-baseline gap-1 truncate">
                <span class="font-mono text-[12px] font-medium lowercase tracking-tight text-base-content/50">
                  runtime
                </span>
                <span class="font-pixel text-[15px] leading-none">English</span>
              </span>
            </a>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                document.getElementById('mobile-menu-btn')?.focus()
              }}
              class="flex h-9 w-9 items-center justify-center rounded-full text-base-content/50 transition hover:bg-base-300 lg:hidden"
              aria-label={tAction(stage, 'closeMenu')}
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          {totalSessions > 0 && (
            <div class="px-3 pb-2">
              <ProgressPill
                a1SessionIds={a1SessionIds}
                b1SessionIds={b1SessionIds}
                totalSessions={totalSessions}
                totalExercises={totalExercises}
              />
            </div>
          )}

          <div class="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 pb-4 pt-1">
            {groups.map((group) => (
              <div key={group.id} class="space-y-0.5">
                <p class="mono-label px-2.5 pb-1.5">{group.label}</p>
                {workspaceLinks
                  .filter((link) => link.group === group.id)
                  .map((link) => renderLink(link.href, link.label, link.icon))}
              </div>
            ))}

            <div class="space-y-0.5">
              <p class="mono-label px-2.5 pb-1.5">{t(stage, 'level')}</p>
              {CERTIFICATE_LEVELS.map((info) => {
                const active = onDashboard && activeLevel === info.level
                const stats = getLevelStats(info.level, state)
                const pct =
                  stats.sessions === 0 ? 0 : Math.round((stats.doneSessions / stats.sessions) * 100)
                return (
                  <a
                    key={info.level}
                    href={route(`/?level=${info.level}`)}
                    onClick={(event) => {
                      if (onDashboard) {
                        event.preventDefault()
                        selectLevel(info.level)
                      } else {
                        setOpen(false)
                      }
                    }}
                    aria-current={active ? 'page' : undefined}
                    class={`flex min-h-9 items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] transition ${
                      active
                        ? 'bg-base-300/70 font-medium text-base-content'
                        : 'text-base-content/55 hover:bg-base-300/40 hover:text-base-content'
                    }`}
                  >
                    <span class="flex items-center gap-2.5 truncate">
                      <Award
                        class={`h-4 w-4 shrink-0 ${active ? 'text-accent' : 'text-base-content/35'}`}
                      />
                      {info.label}
                    </span>
                    <span class="font-mono text-[9px] text-base-content/30">{pct}%</span>
                  </a>
                )
              })}
            </div>
          </div>

          <div class="flex items-center gap-1 border-t border-base-content/[0.06] px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))]">
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new CustomEvent('runtimeenglish:command-palette'))
              }
              class="flex h-8 w-8 items-center justify-center rounded-full text-base-content/50 transition hover:bg-base-300 hover:text-base-content"
              aria-label="Buscar o ir a"
              title="Buscar o ir a (Ctrl/⌘ K)"
            >
              <Search class="h-4 w-4" />
            </button>
            <ThemeToggle />
            <a
              href={route('/settings')}
              class={`flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-base-300 hover:text-base-content ${
                path.startsWith(route('/settings'))
                  ? 'bg-base-300 text-base-content'
                  : 'text-base-content/50'
              }`}
              aria-label="Ajustes"
              title="Ajustes"
            >
              <Settings class="h-4 w-4" />
            </a>
            <span class="ml-auto font-mono text-[9px] text-base-content/25">
              v{CURRENT_APP_VERSION}
            </span>
          </div>
        </div>
      </aside>
    </>
  )
}
