import {
  AudioLines,
  BookmarkCheck,
  Captions,
  Check,
  ExternalLink,
  LocateFixed,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Pause,
  Play,
  Repeat2,
  Search,
  WifiOff,
} from 'lucide-preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { GlossaryEntry } from '../../data/glossary'
import type { VideoLesson } from '../../data/learningResources'
import { useUiStage } from '../../hooks/useUiStage'
import { getVocabularyScore } from '../../lib/glossary'
import { tAction } from '../../lib/i18n'
import { progressStore } from '../../lib/progress'
import { emitToast } from '../../lib/toast'
import { useProgress } from '../../lib/useProgress'
import { getVideoProgress, markVideoCompleted, saveVideoProgress } from '../../lib/videoProgress'
import LinePractice from './LinePractice'
import SubtitleList, { KaraokeText } from './SubtitleList'
import { useOfflineMode } from './useOfflineMode'
import { useTranscriptPlayer } from './useTranscriptPlayer'
import { useYouTubePlayer } from './useYouTubePlayer'
import VideoComprehension from './VideoComprehension'
import VideoPhraseReview from './VideoPhraseReview'
import WordSheet from './WordSheet'

interface Props {
  lesson: VideoLesson
  onProgressChange?: () => void
}

function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export default function VideoLab({ lesson, onProgressChange }: Props) {
  const stage = useUiStage()
  const progress = useProgress()
  const saved = useMemo(() => getVideoProgress(lesson.id), [lesson.id])
  const lastSaveRef = useRef(0)
  const [watched, setWatched] = useState(Boolean(saved?.completed))
  const [query, setQuery] = useState('')
  const [shadowLine, setShadowLine] = useState<number | null>(null)
  const [shadowScore, setShadowScore] = useState<number | null>(null)
  const [word, setWord] = useState<GlossaryEntry | null>(null)
  const [follow, setFollow] = useState(true)
  const [showOnVideo, setShowOnVideo] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [playerVisible, setPlayerVisible] = useState(true)
  const [menuOpen, setMenuOpen] = useState(false)
  const [tab, setTab] = useState<'transcript' | 'practice' | 'phrases' | 'comprehension'>(
    'transcript',
  )
  const playerShellRef = useRef<HTMLDivElement>(null)
  const { offline, setForced, setTransient } = useOfflineMode()
  const knownWords = progress.knownWords ?? {}
  const vocabulary = useMemo(
    () =>
      getVocabularyScore(
        lesson.cues.map((cue) => cue.en),
        knownWords,
      ),
    [lesson.cues, knownWords],
  )
  const wordIsKnown = word ? Boolean(knownWords[word.term.toLowerCase()]) : false

  const playerOptions = {
    initialPosition: saved?.completed ? 0 : saved?.position,
    duration: lesson.durationSeconds,
    onProgress: (position: number, duration: number) => {
      const now = Date.now()
      if (position < 1 || now - lastSaveRef.current < 5000) return
      lastSaveRef.current = now
      saveVideoProgress(lesson.id, {
        position,
        duration: duration || lesson.durationSeconds,
        completed: false,
        updatedAt: now,
      })
      onProgressChange?.()
    },
    onFinish: complete,
  }
  const youtube = useYouTubePlayer(lesson.youtubeId, lesson.cues, {
    ...playerOptions,
    enabled: !offline,
  })
  const transcript = useTranscriptPlayer(lesson.cues, { ...playerOptions, enabled: offline })
  const {
    activeIndex,
    playing,
    error,
    offset,
    rate,
    loopLine,
    autoPause,
    togglePlay,
    cycleRate,
    toggleLoop,
    toggleAutoPause,
    changeOffset,
    seekTo,
    time,
  } = offline ? transcript : youtube

  // Si YouTube no carga (sin red, WebView restrictiva), pasamos a la transcripción
  // solo durante esta sesión; el usuario puede volver a intentar con el botón.
  useEffect(() => {
    if (youtube.error && !offline) setTransient(true)
  }, [youtube.error, offline, setTransient])

  useEffect(() => {
    setWatched(Boolean(getVideoProgress(lesson.id)?.completed))
    setQuery('')
    setShadowLine(null)
    setShadowScore(null)
  }, [lesson.id])

  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === playerShellRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  // On phones the player scrolls away while reading the transcript; the mini
  // control bar below takes over from that moment (and hides again on return).
  useEffect(() => {
    const shell = playerShellRef.current
    if (!shell || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setPlayerVisible(entry.isIntersecting), {
      threshold: 0.2,
      // rootMargin only accepts px/% (rem throws in Chromium): 56px = top bar.
      rootMargin: '-56px 0px 0px 0px',
    })
    observer.observe(shell)
    return () => observer.disconnect()
  }, [lesson.id])

  useEffect(() => {
    if (!menuOpen) return
    const close = (event: Event) => {
      const target = event.target
      if (target instanceof Element && target.closest('[data-video-menu]')) return
      setMenuOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [menuOpen])

  useEffect(() => {
    setMenuOpen(false)
    setTab('transcript')
  }, [lesson.id])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || error) return
      const target = event.target
      if (
        target instanceof Element &&
        target.closest("button, a, input, textarea, select, [contenteditable='true']")
      )
        return
      if (event.code === 'Space') {
        event.preventDefault()
        togglePlay()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        changeOffset(-5)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        changeOffset(5)
      } else if (event.key.toLowerCase() === 'f') {
        setFollow((current) => !current)
      } else if (event.key.toLowerCase() === 'c') {
        setShowOnVideo((current) => !current)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [error, togglePlay, changeOffset])

  const visibleCues = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return lesson.cues
    return lesson.cues.filter((cue) => `${cue.en} ${cue.es ?? ''}`.toLowerCase().includes(needle))
  }, [lesson.cues, query])

  async function repeatLine(index: number, text: string) {
    setShadowLine(index)
    setShadowScore(null)
    try {
      const { recognizeOnce, speechMatchScore } = await import('../../lib/speech')
      const result = await recognizeOnce()
      setShadowScore(
        result.supported ? Math.round(speechMatchScore(text, result.transcript) * 100) : null,
      )
    } catch {
      setShadowScore(null)
    }
  }

  function complete() {
    markVideoCompleted(lesson.id, lesson.durationSeconds)
    setWatched(true)
    onProgressChange?.()
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await playerShellRef.current?.requestFullscreen()
    } catch {
      // WebView o navegador sin soporte: seguimos con el reproductor normal.
    }
  }

  const activeCue = lesson.cues[activeIndex] ?? null
  const youtubeUrl = `https://www.youtube.com/watch?v=${lesson.youtubeId}`
  return (
    <section class="rounded-3xl bg-base-200/60 p-4 ring-1 ring-base-content/[0.04] sm:p-5">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <p class="mono-label truncate text-accent/80">{lesson.topic}</p>
          <h3 class="mt-1 truncate text-[15px] font-semibold tracking-tight text-base-content/90 sm:text-[17px]">
            {lesson.title}
          </h3>
          <p class="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10.5px] text-base-content/45 sm:text-[11.5px]">
            <span class="truncate">{lesson.channel}</span>
            <span aria-hidden="true">·</span>
            <span>{lesson.level}</span>
            <span aria-hidden="true">·</span>
            <span>{lesson.segment}</span>
            {watched && (
              <span class="inline-flex items-center gap-1 rounded-full bg-accent/12 px-2 py-0.5 text-[9px] text-accent">
                <BookmarkCheck class="h-3 w-3" /> {tAction(stage, 'watched')}
              </span>
            )}
          </p>
        </div>
        <div class="relative shrink-0" data-video-menu>
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={tAction(stage, 'moreOptions')}
            title={tAction(stage, 'moreOptions')}
            class="flex h-10 w-10 items-center justify-center rounded-full bg-base-100 text-base-content/55 transition hover:text-base-content lg:h-9 lg:w-9"
          >
            <MoreHorizontal class="h-4 w-4" />
          </button>
          {menuOpen && (
            <div
              role="menu"
              class="absolute right-0 top-10 z-30 w-56 overflow-hidden rounded-xl border border-base-content/10 bg-base-100 p-1 shadow-xl"
            >
              <button
                role="menuitem"
                type="button"
                onClick={() => {
                  setForced(!offline)
                  setMenuOpen(false)
                }}
                class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] text-base-content/70 transition hover:bg-base-200"
              >
                <WifiOff class="h-3.5 w-3.5" />{' '}
                {offline ? tAction(stage, 'onlineMode') : tAction(stage, 'offlineMode')}
              </button>
              <button
                role="menuitem"
                type="button"
                disabled={watched}
                onClick={() => {
                  complete()
                  setMenuOpen(false)
                }}
                class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] text-base-content/70 transition hover:bg-base-200 disabled:opacity-40"
              >
                <Check class="h-3.5 w-3.5" /> {tAction(stage, 'markWatched')}
              </button>
              <a
                role="menuitem"
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] text-base-content/70 transition hover:bg-base-200"
              >
                <ExternalLink class="h-3.5 w-3.5" /> {tAction(stage, 'openYoutube')}
              </a>
            </div>
          )}
        </div>
      </div>

      <p class="mt-2 line-clamp-2 text-[12px] leading-relaxed text-base-content/60 sm:line-clamp-none sm:text-[13px]">
        {lesson.description}
      </p>

      <div
        class="sticky top-[calc(3.5rem+env(safe-area-inset-top,0px))] z-20 mt-3 flex gap-1 overflow-x-auto rounded-xl bg-base-200/95 p-1 backdrop-blur lg:hidden"
        role="tablist"
        aria-label="Actividades del video"
      >
        {(
          [
            ['transcript', stage === 'en' ? 'Transcript' : 'Transcripción'],
            ['practice', 'Practicar'],
            ['phrases', 'Frases'],
            ['comprehension', stage === 'en' ? 'Comprehension' : 'Comprensión'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            class={`min-h-10 shrink-0 cursor-pointer rounded-lg px-3.5 text-[12px] font-medium transition lg:min-h-9 lg:px-3 lg:text-[11px] ${
              tab === id ? 'bg-base-100 text-base-content' : 'text-base-content/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div class="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(340px,0.8fr)] xl:grid-cols-[minmax(0,1.25fr)_minmax(380px,0.75fr)]">
        {/* Desktop: the player stays pinned while the transcript column scrolls. */}
        <div class="space-y-3 lg:sticky lg:top-4 lg:self-start">
          <div
            ref={playerShellRef}
            class={`video-player-shell group/player relative overflow-hidden rounded-2xl bg-black ${isFullscreen ? 'flex items-center justify-center' : ''}`}
          >
            {offline ? (
              <div
                class={`flex w-full flex-col justify-center bg-neutral px-6 text-center text-neutral-content ${isFullscreen ? 'h-full' : 'aspect-video'}`}
              >
                <p class="mono-label text-accent">{tAction(stage, 'transcriptMode')}</p>
                <p class="mt-4 text-[17px] font-medium leading-relaxed text-neutral-content sm:text-[22px]">
                  {activeCue ? (
                    <KaraokeText cue={activeCue} currentTime={time + offset} onDark />
                  ) : (
                    tAction(stage, 'offlineHint')
                  )}
                </p>
                {activeCue?.es && (
                  <p class="mt-2 text-[12px] text-neutral-content/60 sm:text-[14px]">
                    {activeCue.es}
                  </p>
                )}
                <p class="mx-auto mt-6 max-w-md text-[11px] leading-relaxed text-neutral-content/45">
                  {tAction(stage, 'offlineHint')}
                </p>
              </div>
            ) : error ? (
              <div class="flex aspect-video w-full flex-col items-center justify-center gap-2 px-6 text-center">
                <p class="text-[13px] text-white/70">{tAction(stage, 'playerUnavailable')}</p>
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn btn-sm btn-primary rounded-xl"
                >
                  {tAction(stage, 'openYoutube')}
                </a>
              </div>
            ) : (
              <>
                <div
                  ref={youtube.mountRef}
                  class={isFullscreen ? 'h-full w-full' : 'aspect-video w-full'}
                />
                {showOnVideo && activeCue && (
                  <div class="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/70 to-transparent px-4 pb-5 pt-12 text-center sm:px-8 sm:pb-7">
                    <p class="text-[15px] font-medium leading-snug text-white drop-shadow sm:text-[19px]">
                      <KaraokeText cue={activeCue} currentTime={time + offset} onDark />
                    </p>
                    {activeCue.es && (
                      <p class="mt-1 text-[11px] leading-snug text-white/70 sm:text-[13px]">
                        {activeCue.es}
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              class="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white/80 opacity-90 backdrop-blur transition hover:bg-black/75 hover:text-white focus:opacity-100 active:opacity-100 sm:h-9 sm:w-9 sm:opacity-0 sm:group-hover/player:opacity-100"
              aria-label={tAction(stage, isFullscreen ? 'exitFullscreen' : 'fullscreen')}
              title={tAction(stage, isFullscreen ? 'exitFullscreen' : 'fullscreen')}
            >
              {isFullscreen ? <Minimize2 class="h-4 w-4" /> : <Maximize2 class="h-4 w-4" />}
            </button>
          </div>

          <div class="flex min-h-11 items-center gap-2.5">
            <span class="w-9 shrink-0 text-right font-mono text-[10px] tabular-nums text-base-content/40">
              {formatClock(time)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(1, Math.floor(lesson.durationSeconds))}
              step={1}
              value={Math.min(Math.floor(time), Math.floor(lesson.durationSeconds))}
              onInput={(event) => seekTo(Number((event.target as HTMLInputElement).value))}
              aria-label="Posición del video"
              class="range range-sm flex-1 accent-accent sm:range-xs"
            />
            <span class="w-9 shrink-0 font-mono text-[10px] tabular-nums text-base-content/40">
              {formatClock(lesson.durationSeconds)}
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={togglePlay}
              disabled={error}
              class="flex h-11 items-center gap-1.5 rounded-full bg-accent px-4 text-[12px] font-medium text-accent-content transition hover:opacity-90 disabled:opacity-40 lg:h-10 lg:px-3.5 lg:text-[11px]"
            >
              {playing ? <Pause class="h-3.5 w-3.5" /> : <Play class="h-3.5 w-3.5" />}
              <span class="hidden sm:inline">{tAction(stage, playing ? 'pause' : 'play')}</span>
            </button>

            <div class="flex h-11 items-center rounded-full bg-base-100 px-1 lg:h-10">
              <button
                type="button"
                onClick={() => changeOffset(-5)}
                class="h-9 cursor-pointer rounded-full px-2.5 font-mono text-[11px] text-base-content/55 transition hover:text-base-content lg:h-8 lg:px-2"
                title="−5s"
              >
                −5s
              </button>
              <span class="min-w-[2.4rem] text-center font-mono text-[10px] text-base-content/35">
                {offset >= 0 ? `+${offset}` : offset}s
              </span>
              <button
                type="button"
                onClick={() => changeOffset(5)}
                class="h-9 cursor-pointer rounded-full px-2.5 font-mono text-[11px] text-base-content/55 transition hover:text-base-content lg:h-8 lg:px-2"
                title="+5s"
              >
                +5s
              </button>
            </div>

            <button
              type="button"
              onClick={cycleRate}
              disabled={error}
              class="h-11 cursor-pointer rounded-full bg-base-100 px-3 font-mono text-[11px] text-base-content/60 transition hover:text-base-content disabled:opacity-40 lg:h-10 lg:px-2.5"
              aria-label={`${tAction(stage, 'speed')}: ${rate}×`}
              title={tAction(stage, 'speed')}
            >
              {rate}×
            </button>
            <button
              type="button"
              onClick={toggleLoop}
              aria-pressed={loopLine}
              disabled={error}
              aria-label={tAction(stage, 'repeatLine')}
              title={tAction(stage, 'repeatLine')}
              class={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition disabled:opacity-40 lg:h-10 lg:w-10 ${loopLine ? 'bg-accent/15 text-accent' : 'bg-base-100 text-base-content/60 hover:text-base-content'}`}
            >
              <Repeat2 class="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleAutoPause}
              aria-pressed={autoPause}
              disabled={error}
              aria-label={tAction(stage, 'listenDrill')}
              title={tAction(stage, 'listenDrill')}
              class={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition disabled:opacity-40 lg:h-10 lg:w-10 ${autoPause ? 'bg-accent/15 text-accent' : 'bg-base-100 text-base-content/60 hover:text-base-content'}`}
            >
              <AudioLines class="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setFollow((current) => !current)}
              aria-pressed={follow}
              aria-label={tAction(stage, 'follow')}
              title={tAction(stage, 'follow')}
              class={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition lg:h-10 lg:w-10 ${follow ? 'bg-accent/15 text-accent' : 'bg-base-100 text-base-content/60 hover:text-base-content'}`}
            >
              <LocateFixed class="h-4 w-4" />
            </button>
            {!offline && (
              <button
                type="button"
                onClick={() => setShowOnVideo((current) => !current)}
                aria-pressed={showOnVideo}
                aria-label={tAction(stage, 'subtitlesOnVideo')}
                title={tAction(stage, 'subtitlesOnVideo')}
                class={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition lg:h-10 lg:w-10 ${showOnVideo ? 'bg-accent/15 text-accent' : 'bg-base-100 text-base-content/60 hover:text-base-content'}`}
              >
                <Captions class="h-4 w-4" />
              </button>
            )}
          </div>

          <p class="hidden px-1 text-[10px] text-base-content/30 sm:block">
            {tAction(stage, 'keyboardHint')}
          </p>
        </div>

        <div class="space-y-2 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-6rem)] lg:self-start">
          <div
            class={`${tab === 'transcript' ? '' : 'hidden'} space-y-2 transition-opacity transition-discrete duration-150 starting:opacity-0 lg:block`}
          >
            <div class="flex items-center justify-between gap-2 px-1">
              <p class="mono-label text-base-content/40" aria-live="polite">
                {tAction(stage, 'subtitlesTitle')}
              </p>
              <span class="flex items-center gap-2 font-mono text-[10px] text-base-content/30">
                {vocabulary.total > 0 && (
                  <span
                    class="rounded-full bg-base-100 px-2 py-0.5 text-base-content/40"
                    title={`${vocabulary.known}/${vocabulary.total} ${tAction(stage, 'knownWords')}`}
                  >
                    {vocabulary.pct}% {tAction(stage, 'known')}
                  </span>
                )}
                <span>
                  {activeIndex >= 0
                    ? `${activeIndex + 1}/${lesson.cues.length}`
                    : lesson.cues.length}
                </span>
              </span>
            </div>
            <label class="flex h-11 items-center gap-2 rounded-xl bg-base-100 px-3 lg:h-10">
              <Search class="h-3.5 w-3.5 text-base-content/35" />
              <input
                type="search"
                value={query}
                onInput={(event) => setQuery((event.target as HTMLInputElement).value)}
                placeholder={tAction(stage, 'searchTranscript')}
                aria-label={tAction(stage, 'searchTranscript')}
                class="w-full bg-transparent text-[11px] text-base-content/80 outline-none placeholder:text-base-content/30"
              />
            </label>
            {visibleCues.length === 0 ? (
              <div class="rounded-2xl bg-base-100 p-4 text-center text-[12px] text-base-content/50">
                {tAction(stage, 'noCueMatch')}
              </div>
            ) : (
              <SubtitleList
                cues={visibleCues}
                activeIndex={activeIndex}
                playing={playing}
                follow={follow}
                onSeek={seekTo}
                onWord={setWord}
                onUserScroll={() => setFollow(false)}
                onShadow={repeatLine}
                shadowLine={shadowLine}
                shadowScore={shadowScore}
                listening={tAction(stage, 'listening')}
                shadowLabel={tAction(stage, 'shadowLine')}
                matchLabel={tAction(stage, 'matchPercent')}
                currentTime={time + offset}
              />
            )}
            <p class="px-1 text-[11px] leading-relaxed text-base-content/40">
              {tAction(stage, 'subtitlesNote')} {tAction(stage, 'wordTapHint')}
            </p>
          </div>
          <div
            class={`${tab === 'practice' ? '' : 'hidden'} transition-opacity transition-discrete duration-150 starting:opacity-0 lg:block`}
          >
            <LinePractice cue={activeCue} stage={stage} />
          </div>
          <div
            class={`${tab === 'phrases' ? '' : 'hidden'} transition-opacity transition-discrete duration-150 starting:opacity-0 lg:block`}
          >
            <VideoPhraseReview cues={lesson.cues} />
          </div>
        </div>
      </div>

      {/* Phone mini-player: takes over when the real player has scrolled away,
          so play/pause and the current line are always reachable. */}
      {!playerVisible && !error && (
        <div
          data-video-miniplayer
          class="fixed inset-x-3 bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px))] z-40 animate-sheet-up print:hidden lg:hidden"
        >
          <div class="relative overflow-hidden rounded-2xl bg-base-200/95 shadow-xl ring-1 ring-base-content/10 backdrop-blur">
            <div class="absolute inset-x-0 top-0 h-0.5 bg-base-content/10" aria-hidden="true">
              <div
                class="h-full bg-accent transition-[width] duration-300"
                style={{
                  width: `${lesson.durationSeconds > 0 ? Math.min(100, Math.max(0, (time / lesson.durationSeconds) * 100)) : 0}%`,
                }}
              />
            </div>
            <div class="flex items-center gap-2 p-2 pt-2.5">
              <button
                type="button"
                onClick={togglePlay}
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-content transition active:scale-[0.97]"
                aria-label={tAction(stage, playing ? 'pause' : 'play')}
              >
                {playing ? <Pause class="h-4 w-4" /> : <Play class="h-4 w-4" />}
              </button>
              <button
                type="button"
                class="min-w-0 flex-1 text-left"
                aria-label={activeCue ? `Ir a: ${activeCue.en}` : undefined}
                onClick={() => {
                  if (activeCue) seekTo(activeCue.start)
                  playerShellRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
              >
                <span class="block truncate text-[12px] font-medium leading-snug">
                  {activeCue?.en ?? lesson.title}
                </span>
                <span class="block truncate font-mono text-[10px] tabular-nums text-base-content/45">
                  {formatClock(time)} / {formatClock(lesson.durationSeconds)}
                  {activeCue?.es ? ` · ${activeCue.es}` : ''}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      <WordSheet
        entry={word}
        known={wordIsKnown}
        stage={stage}
        onClose={() => setWord(null)}
        onMarkKnown={() => {
          if (word) progressStore.markWordKnown(word.term)
          setWord(null)
        }}
        onForget={() => {
          if (word) progressStore.forgetWord(word.term)
          setWord(null)
        }}
        onReviewLater={() => {
          if (!word) return
          progressStore.savePhrase(word.term, word.es, 'Vocabulario')
          emitToast(`«${word.term}» añadida al diccionario para repasar.`, 'success')
          setWord(null)
        }}
      />

      <div
        class={`mt-5 ${tab === 'comprehension' ? '' : 'hidden lg:block'} transition-opacity transition-discrete duration-150 starting:opacity-0`}
      >
        <VideoComprehension
          lessonId={lesson.id}
          questions={lesson.questions}
          stage={stage}
          title={tAction(stage, 'comprehension')}
          tip={tAction(stage, 'comprehensionTip')}
        />
      </div>
    </section>
  )
}
