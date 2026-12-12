import { LocateFixed, Mic } from 'lucide-preact'
import { useEffect, useMemo, useRef } from 'preact/hooks'
import type { VideoCue } from '../../data/learningResources'
import { type GlossaryEntry, lookupWord, splitGlossaryWords } from '../../lib/glossary'
import SavePhraseButton from '../session/SavePhraseButton'

interface Props {
  cues: VideoCue[]
  activeIndex: number
  playing: boolean
  follow: boolean
  onShadow(index: number, text: string): void
  /** El usuario scrolleó a mano: el padre debe desactivar "Seguir". */
  onUserScroll?(): void
  shadowLine: number | null
  shadowScore: number | null
  listening: string
  shadowLabel: string
  matchLabel: string
  onSeek(seconds: number): void
  /** Abre la ficha de una palabra del glosario técnico. */
  onWord?(entry: GlossaryEntry): void
  /** Tiempo efectivo del reproductor, para resaltar la palabra que suena. */
  currentTime: number
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function splitHighlight(cue: VideoCue): string[] {
  const words = cue.highlight ?? []
  if (words.length === 0) return [cue.en]
  const pattern = new RegExp(`(${words.map(escapeRegExp).join('|')})`, 'gi')
  return cue.en.split(pattern)
}

const WORD_BUTTON =
  'cursor-pointer rounded-sm underline decoration-base-content/25 decoration-dotted underline-offset-[3px] transition hover:text-accent hover:decoration-accent/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'

/** Pinta una frase y convierte en botón cada palabra del glosario. */
function GlossaryWords({
  text,
  onWord,
}: {
  text: string
  onWord?: (entry: GlossaryEntry) => void
}) {
  const segments = useMemo(() => splitGlossaryWords(text), [text])
  return (
    <>
      {segments.map((segment, index) => {
        if (!segment.entry || !onWord) return <span key={index}>{segment.text}</span>
        const entry = segment.entry
        return (
          <button
            key={index}
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onWord(entry)
            }}
            title={`${entry.es} · ${entry.term}`}
            class={WORD_BUTTON}
          >
            {segment.text}
          </button>
        )
      })}
    </>
  )
}

export function HighlightedText({
  cue,
  onWord,
}: {
  cue: VideoCue
  onWord?: (entry: GlossaryEntry) => void
}) {
  const parts = useMemo(() => splitHighlight(cue), [cue])
  const words = useMemo(() => (cue.highlight ?? []).map((word) => word.toLowerCase()), [cue])
  return (
    <span>
      {parts.map((part, index) =>
        words.includes(part.toLowerCase()) ? (
          <mark key={index} class="rounded bg-accent/25 px-0.5 text-accent">
            {part}
          </mark>
        ) : (
          <GlossaryWords key={index} text={part} onWord={onWord} />
        ),
      )}
    </span>
  )
}

/** Resaltado palabra por palabra: la palabra en curso se ilumina y las demás se atenúan. */
export function KaraokeText({
  cue,
  currentTime,
  onDark = false,
  onWord,
}: {
  cue: VideoCue
  currentTime: number
  onDark?: boolean
  onWord?: (entry: GlossaryEntry) => void
}) {
  const words = useMemo(() => cue.en.split(/\s+/).filter(Boolean), [cue.en])
  if (!words.length) return <span>{cue.en}</span>

  const duration = Math.max(cue.end - cue.start, 0.1)
  const progress = Math.min(1, Math.max(0, (currentTime - cue.start) / duration))
  const timings = cue.words

  let activeIndex: number
  if (timings?.length) {
    // Tiempos reales por palabra (YouTube ASR): encontramos la palabra en curso.
    const local = currentTime - cue.start
    const found = timings.findIndex((word) => local >= word.t && local < word.t + word.d)
    activeIndex =
      found >= 0
        ? Math.min(found, words.length - 1)
        : local < timings[0].t
          ? 0
          : Math.min(timings.length - 1, words.length - 1)
  } else {
    // Sin datos por palabra: reparto proporcional dentro de la línea.
    activeIndex = Math.min(words.length - 1, Math.floor(progress * words.length))
  }

  return (
    <span>
      {words.map((word, index) => {
        const color =
          index === activeIndex
            ? 'rounded bg-accent/25 px-0.5 text-accent'
            : index < activeIndex
              ? onDark
                ? 'text-white/45'
                : 'text-base-content/40'
              : onDark
                ? 'text-white'
                : 'text-base-content/85'
        const entry = onWord ? lookupWord(word) : null
        const content = `${word}${index < words.length - 1 ? ' ' : ''}`
        return entry && onWord ? (
          <button
            key={`${index}-${word}`}
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onWord(entry)
            }}
            title={`${entry.es} · ${entry.term}`}
            class={`${color} ${WORD_BUTTON}`}
          >
            {content}
          </button>
        ) : (
          <span key={`${index}-${word}`} class={color}>
            {content}
          </span>
        )
      })}
    </span>
  )
}

export default function SubtitleList({
  cues,
  activeIndex,
  playing,
  follow,
  onShadow,
  onUserScroll,
  shadowLine,
  shadowScore,
  listening,
  shadowLabel,
  matchLabel,
  onSeek,
  onWord,
  currentTime,
}: Props) {
  const activeRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const lastAutoScrollRef = useRef(0)

  useEffect(() => {
    if (!playing || !follow) return
    const list = listRef.current
    const active = activeRef.current
    if (!list || !active) return
    // Desplazamos solo la lista (nunca la página) y marcamos el evento como
    // programado para que no desactive el seguimiento.
    const listBox = list.getBoundingClientRect()
    const activeBox = active.getBoundingClientRect()
    const delta = activeBox.top - listBox.top - (listBox.height - activeBox.height) / 2
    if (Math.abs(delta) > 1) {
      lastAutoScrollRef.current = Date.now()
      list.scrollTop += delta
    }
  }, [activeIndex, playing, follow])

  function handleScroll() {
    if (!onUserScroll) return
    if (Date.now() - lastAutoScrollRef.current < 250) return
    onUserScroll()
  }

  return (
    <div
      ref={listRef}
      onScroll={handleScroll}
      class="mt-2 max-h-[min(56dvh,520px)] space-y-1 overflow-y-auto overscroll-contain rounded-2xl bg-base-100/70 p-2 [scroll-behavior:auto] lg:max-h-[min(560px,calc(100dvh-13rem))]"
    >
      {cues.map((cue, index) => {
        const active = index === activeIndex
        return (
          <div
            key={`${cue.start}-${index}`}
            class={`group relative flex w-full items-start gap-2 rounded-xl px-3.5 py-3 text-left transition ${
              active ? 'bg-accent/10 ring-1 ring-accent/25' : 'hover:bg-base-200/70'
            }`}
          >
            <div class="min-w-0 flex-1">
              <p
                class={`block font-mono text-[14px] leading-relaxed sm:text-[15px] ${active ? 'text-base-content' : 'text-base-content/70'}`}
              >
                {active ? (
                  <KaraokeText cue={cue} currentTime={currentTime} onWord={onWord} />
                ) : (
                  <HighlightedText cue={cue} onWord={onWord} />
                )}
              </p>
              {active && cue.es && (
                <p class="mt-1 block text-[12.5px] text-base-content/60">{cue.es}</p>
              )}
            </div>
            <span
              class={`flex shrink-0 items-center gap-0.5 transition ${
                active ? 'opacity-100' : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100'
              }`}
            >
              <button
                ref={active ? activeRef : undefined}
                type="button"
                onClick={() => onSeek(cue.start)}
                class="flex h-10 w-10 items-center justify-center rounded-full text-base-content/35 transition hover:bg-base-200 hover:text-accent sm:h-8 sm:w-8"
                aria-label={`Ir a: ${cue.en}`}
                title="Ir a esta línea"
              >
                <LocateFixed class="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onShadow(index, cue.en)}
                class={`flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-base-200 hover:text-accent sm:h-8 sm:w-8 ${shadowLine === index ? 'text-accent' : 'text-base-content/40'}`}
                aria-label={`${shadowLabel}: ${cue.en}`}
                title={shadowLabel}
              >
                <Mic class="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <SavePhraseButton en={cue.en} es={cue.es ?? cue.en} source="VideoLab" />
            </span>
            {shadowLine === index && (
              <span class="absolute right-3 top-0 mt-0.5 text-[10px] text-accent/80">
                {shadowScore === null ? listening : `${matchLabel}: ${shadowScore}%`}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}
