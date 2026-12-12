import {
  Award,
  BarChart3,
  BookOpen,
  BookText,
  CirclePlay,
  Dumbbell,
  LayoutGrid,
  MessageSquare,
  Mic,
  Search,
  Settings,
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

  // `tabBar` destinations already live in the mobile bottom bar (and the logo /
  // search live in the mobile top bar), so the phone drawer only carries what
  // those bars don't: secondary tools and progress. Desktop shows everything.
  const workspaceLinks = [
    {
      href: '/',
      label: t(stage, 'roadmap'),
      icon: LayoutGrid,
      group: 'main' as const,
      tabBar: true,
    },
    {
      href: '/practice',
      label: stage === 'en' ? 'Practice' : 'Práctica',
      icon: Dumbbell,
      group: 'main' as const,
      tabBar: true,
    },
    {
      href: '/learn',
      label: stage === 'en' ? 'Learn on your own' : 'Aprende por tu cuenta',
      icon: CirclePlay,
      group: 'main' as const,
      tabBar: true,
    },
    {
      href: '/dictionary',
      label: stage === 'en' ? 'Dictionary' : 'Diccionario',
      icon: BookText,
      group: 'main' as const,
      tabBar: true,
    },
    {
      href: '/my-lessons',
      label: stage === 'en' ? 'My lessons' : 'Mis lecciones',
      icon: BookOpen,
      group: 'main' as const,
      tabBar: false,
    },
    {
      href: '/interview',
      label: stage === 'en' ? 'Interview drill' : 'Simulacro de entrevista',
      icon: Mic,
      group: 'tools' as const,
      tabBar: false,
    },
    {
      href: '/slang',
      label: t(stage, 'slang'),
      icon: MessageSquare,
      group: 'tools' as const,
      tabBar: false,
    },
    {
      href: '/progress',
      label: stage === 'en' ? 'My progress' : 'Mi progreso',
      icon: BarChart3,
      group: 'progress' as const,
      tabBar: false,
    },
    {
      href: '/certificate',
      label: stage === 'en' ? 'Certificate' : 'Certificado',
      icon: Award,
      group: 'progress' as const,
      tabBar: false,
    },
    {
      href: '/achievements',
      label: t(stage, 'achievements'),
      icon: Trophy,
      group: 'progress' as const,
      tabBar: false,
    },
  ]

  const groups = [
    { id: 'main', label: t(stage, 'workspace') },
    { id: 'tools', label: stage === 'en' ? 'Tools' : 'Herramientas' },
    { id: 'progress', label: t(stage, 'progress') },
  ] as const

  const renderLink = (href: string, label: string, Icon: typeof LayoutGrid, tabBar: boolean) => {
    const routedHref = route(href)
    const active = href === '/' ? path === routedHref : path.startsWith(routedHref)
    return (
      <a
        href={routedHref}
        onClick={() => setOpen(false)}
        aria-current={active ? 'page' : undefined}
        class={`${tabBar ? 'hidden lg:flex' : 'flex'} min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm transition lg:min-h-9 lg:gap-2.5 lg:rounded-lg lg:px-2.5 lg:py-1.5 lg:text-[12.5px] ${
          active
            ? 'bg-base-300/70 font-medium text-base-content'
            : 'text-base-content/55 hover:bg-base-300/40 hover:text-base-content'
        }`}
      >
        <Icon
          class={`h-5 w-5 shrink-0 lg:h-4 lg:w-4 ${active ? 'text-accent' : 'text-base-content/35'}`}
        />
        <span class="truncate">{label}</span>
      </a>
    )
  }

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
        class={`fixed inset-y-0 left-0 z-50 flex w-[min(84vw,280px)] flex-col border-r border-base-content/[0.06] bg-base-100 transition-transform duration-200 print:hidden lg:left-[max(0px,calc((100vw-1600px)/2))] lg:w-[252px] lg:translate-x-0 lg:border-r-0 lg:bg-transparent ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div class="flex min-h-0 flex-1 flex-col">
          <div class="flex items-center justify-between gap-2 px-3 pb-2 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] lg:px-4 lg:pb-2.5 lg:pt-5">
            {/* Desktop brand; on phones the top bar already shows it. */}
            <a
              href={route('/')}
              onClick={() => setOpen(false)}
              class="group hidden min-h-10 min-w-0 select-none items-center gap-2 lg:flex"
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
            <p class="px-1 font-pixel text-[15px] lg:hidden">{stage === 'en' ? 'Menu' : 'Menú'}</p>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                document.getElementById('mobile-menu-btn')?.focus()
              }}
              class="flex h-11 w-11 items-center justify-center rounded-full text-base-content/50 transition hover:bg-base-300 lg:hidden"
              aria-label={tAction(stage, 'closeMenu')}
            >
              <X class="h-5 w-5" />
            </button>
          </div>

          {/* Level first: it is the dashboard filter, not another destination. */}
          <fieldset
            class="mx-3 mb-1 grid grid-cols-3 gap-0.5 rounded-xl border-0 bg-base-200/60 p-1"
            aria-label={t(stage, 'level')}
          >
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
                  class={`flex min-h-11 items-center justify-center gap-1 rounded-lg px-1 text-[11px] font-medium transition lg:min-h-9 ${
                    active
                      ? 'bg-base-100 text-base-content shadow-sm'
                      : 'text-base-content/50 hover:text-base-content/75'
                  }`}
                >
                  <span>{info.label}</span>
                  <span
                    class={`font-mono text-[9px] tabular-nums ${active ? 'text-accent' : 'text-base-content/35'}`}
                  >
                    {pct}%
                  </span>
                </a>
              )
            })}
          </fieldset>

          {totalSessions > 0 && (
            <div class="hidden px-3 pb-2 lg:block">
              <ProgressPill
                a1SessionIds={a1SessionIds}
                b1SessionIds={b1SessionIds}
                totalSessions={totalSessions}
                totalExercises={totalExercises}
              />
            </div>
          )}

          <nav
            class="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 pb-4 pt-2"
            aria-label={stage === 'en' ? 'Sections' : 'Secciones'}
          >
            {groups.map((group) => (
              <div key={group.id} class="space-y-0.5">
                <p class="mono-label hidden px-2.5 pb-1.5 lg:block">{group.label}</p>
                {workspaceLinks
                  .filter((link) => link.group === group.id)
                  .map((link) => renderLink(link.href, link.label, link.icon, link.tabBar))}
              </div>
            ))}
          </nav>

          {/* Desktop-only utility row; phones use the top bar, tab bar and Ajustes. */}
          <div class="hidden items-center gap-1 border-t border-base-content/[0.06] px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] lg:flex">
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new CustomEvent('runtimeenglish:command-palette'))
              }
              class="flex h-9 w-9 items-center justify-center rounded-full text-base-content/50 transition hover:bg-base-300 hover:text-base-content"
              aria-label="Buscar o ir a"
              title="Buscar o ir a (Ctrl/⌘ K)"
            >
              <Search class="h-4 w-4" />
            </button>
            <ThemeToggle />
            <a
              href={route('/settings')}
              class={`flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-base-300 hover:text-base-content ${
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
