import {
  Award,
  BookText,
  CirclePlay,
  Dumbbell,
  Home,
  MessageSquare,
  Mic,
  Moon,
  Search,
  Settings,
  Sparkles,
  Trophy,
} from 'lucide-preact'
import type { ComponentType } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { progressStore } from '../../lib/progress'
import { route } from '../../lib/routes'
import { useProgress } from '../../lib/useProgress'

type IconComponent = ComponentType<{ class?: string }>

interface CommandItem {
  id: string
  label: string
  hint?: string
  href?: string
  action?: () => void
  icon: IconComponent
  group: 'Ir a' | 'Acciones'
}

const NAV_ITEMS: { href: string; label: string; icon: IconComponent }[] = [
  { href: '/', label: 'Inicio', icon: Home },
  { href: '/practice', label: 'Práctica', icon: Dumbbell },
  { href: '/learn', label: 'Aprende por tu cuenta', icon: CirclePlay },
  { href: '/dictionary', label: 'Diccionario', icon: BookText },
  { href: '/placement', label: 'Test de nivel', icon: Sparkles },
  { href: '/slang', label: 'Slang 2026', icon: MessageSquare },
  { href: '/certificate', label: 'Certificado', icon: Award },
  { href: '/achievements', label: 'Logros', icon: Trophy },
  { href: '/settings', label: 'Ajustes', icon: Settings },
  { href: '/search', label: 'Buscar contenido', icon: Search },
]

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

export function filterCommands(commands: CommandItem[], query: string): CommandItem[] {
  const needle = normalize(query)
  if (!needle) return commands
  return commands.filter(
    (command) =>
      normalize(command.label).includes(needle) || normalize(command.hint ?? '').includes(needle),
  )
}

interface Props {
  /** Tests can observe navigation without touching window.location. */
  onNavigate?: (href: string) => void
}

/**
 * Quick switcher (Cmd/Ctrl+K): jump anywhere or run a learning action without
 * hunting through the sidebar.
 */
export default function CommandPalette({ onNavigate }: Props) {
  const state = useProgress()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const commands = useMemo<CommandItem[]>(() => {
    const dark = state.settings.theme !== 'light'
    return [
      ...NAV_ITEMS.map((item) => ({
        id: `nav-${item.href}`,
        label: item.label,
        href: item.href,
        icon: item.icon,
        group: 'Ir a' as const,
      })),
      {
        id: 'action-review',
        label: 'Repasar ahora',
        hint: 'SRS y frases vencidas',
        href: '/practice?mode=review',
        icon: Dumbbell,
        group: 'Acciones',
      },
      {
        id: 'action-focus',
        label: 'Entrenar mis fallos',
        hint: 'Ronda con tus patrones de error',
        href: '/practice?mode=focus',
        icon: Sparkles,
        group: 'Acciones',
      },
      {
        id: 'action-interview',
        label: 'Simulacro de entrevista',
        hint: 'Preguntas con tiempo y rúbrica',
        href: '/interview',
        icon: Award,
        group: 'Acciones',
      },
      {
        id: 'action-standup',
        label: 'Drill de standup',
        hint: 'Ayer · hoy · bloqueos',
        href: '/standup',
        icon: Mic,
        group: 'Acciones',
      },
      {
        id: 'action-theme',
        label: dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro',
        icon: Moon,
        group: 'Acciones',
        action: () => progressStore.setTheme(dark ? 'light' : 'dark'),
      },
    ]
  }, [state.settings.theme])

  const results = useMemo(() => filterCommands(commands, query), [commands, query])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((value) => !value)
        setQuery('')
        setActive(0)
      } else if (event.key === 'Escape' && open) {
        setOpen(false)
      }
    }
    const onOpen = () => {
      setOpen(true)
      setQuery('')
      setActive(0)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('runtimeenglish:command-palette', onOpen)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('runtimeenglish:command-palette', onOpen)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20)
    document.body.style.overflow = 'hidden'
    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    setActive(0)
  }, [query])

  if (!open) return null

  const go = (command: CommandItem) => {
    setOpen(false)
    if (command.action) {
      command.action()
      return
    }
    if (!command.href) return
    const href = route(command.href)
    if (onNavigate) onNavigate(href)
    else window.location.assign(href)
  }

  return (
    <div class="fixed inset-0 z-[60] flex items-start justify-center px-3 pt-[12vh]">
      <button
        type="button"
        aria-label="Cerrar búsqueda"
        onClick={() => setOpen(false)}
        class="absolute inset-0 cursor-default bg-black/55 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Buscar o ir a"
        class="relative w-full max-w-lg overflow-hidden rounded-2xl bg-base-100 ring-1 ring-base-content/10 shadow-2xl animate-pop"
      >
        <div class="flex items-center gap-2 border-b border-base-content/[0.06] px-3.5">
          <Search class="h-4 w-4 shrink-0 text-base-content/35" />
          <input
            ref={inputRef}
            value={query}
            onInput={(event) => setQuery((event.target as HTMLInputElement).value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActive((value) => Math.min(results.length - 1, value + 1))
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActive((value) => Math.max(0, value - 1))
              } else if (event.key === 'Enter') {
                event.preventDefault()
                const command = results[active]
                if (command) go(command)
              }
            }}
            placeholder="Busca una página o una acción…"
            aria-label="Buscar o ir a"
            class="h-12 flex-1 bg-transparent text-[13px] text-base-content outline-none placeholder:text-base-content/30"
          />
          <kbd class="hidden rounded-md bg-base-200 px-1.5 py-0.5 font-mono text-[9px] text-base-content/40 sm:block">
            esc
          </kbd>
        </div>

        <div class="max-h-[55vh] overflow-y-auto p-1.5">
          {results.length === 0 ? (
            <p class="px-3 py-6 text-center text-[12px] text-base-content/45">
              Nada coincide con “{query}”.
            </p>
          ) : (
            results.map((command, index) => (
              <button
                key={command.id}
                type="button"
                onClick={() => go(command)}
                onMouseEnter={() => setActive(index)}
                class={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition ${
                  index === active ? 'bg-base-200' : 'hover:bg-base-200/60'
                }`}
              >
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-base-200 text-base-content/50">
                  <command.icon class="h-3.5 w-3.5" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-[12.5px] text-base-content/85">
                    {command.label}
                  </span>
                  {command.hint && (
                    <span class="block truncate text-[10px] text-base-content/35">
                      {command.hint}
                    </span>
                  )}
                </span>
                <span class="shrink-0 font-mono text-[8.5px] uppercase tracking-wide text-base-content/25">
                  {command.group}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
