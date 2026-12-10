import { BookText, CirclePlay, Dumbbell, House, Settings } from 'lucide-preact'
import { useSidebarNav } from '../../hooks/useSidebarNav'
import { route } from '../../lib/routes'

const ITEMS = [
  { href: '/', label: 'Inicio', icon: House },
  { href: '/practice', label: 'Práctica', icon: Dumbbell },
  { href: '/learn', label: 'Aprender', icon: CirclePlay },
  { href: '/dictionary', label: 'Frases', icon: BookText },
  { href: '/settings', label: 'Ajustes', icon: Settings },
] as const

/**
 * App-style bottom navigation on phones. Hidden while a lesson is open (the
 * exercise runner has its own sticky controls) and on desktop (sidebar).
 */
export default function MobileTabBar() {
  const { path } = useSidebarNav()
  if (path.startsWith('/session') || path.startsWith('/my-lesson')) return null

  return (
    <nav
      class="fixed inset-x-0 bottom-0 z-20 border-t border-base-content/[0.06] bg-base-100/90 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-xl lg:hidden print:hidden"
      aria-label="Navegación inferior"
    >
      <div class="mx-auto grid max-w-md grid-cols-5">
        {ITEMS.map((item) => {
          const href = route(item.href)
          const active =
            item.href === '/' ? path === '/' || path === '/index.html' : path.startsWith(href)
          return (
            <a
              key={item.href}
              href={href}
              aria-current={active ? 'page' : undefined}
              class={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[9px] font-medium transition ${
                active ? 'text-accent' : 'text-base-content/45 hover:text-base-content/70'
              }`}
            >
              <span
                class={`flex h-6 w-10 items-center justify-center rounded-full transition ${
                  active ? 'bg-accent/12' : ''
                }`}
              >
                <item.icon class="h-[17px] w-[17px]" />
              </span>
              {item.label}
            </a>
          )
        })}
      </div>
    </nav>
  )
}
