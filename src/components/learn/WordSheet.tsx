import { BookOpen, Check, RotateCcw, Volume2 } from 'lucide-preact'
import type { GlossaryEntry } from '../../data/glossary'
import type { UiStage } from '../../lib/i18n'
import { tAction } from '../../lib/i18n'
import ResponsiveDialog from '../ui/ResponsiveDialog'

interface Props {
  entry: GlossaryEntry | null
  known: boolean
  stage: UiStage
  onClose(): void
  onMarkKnown(): void
  onForget(): void
  /** Manda la palabra al diccionario con repetición espaciada. */
  onReviewLater(): void
}

/**
 * Ficha de una palabra del glosario. Se abre desde el transcript y respeta el
 * patrón de diálogos de la app (hoja en móvil, modal en escritorio).
 */
export default function WordSheet({
  entry,
  known,
  stage,
  onClose,
  onMarkKnown,
  onForget,
  onReviewLater,
}: Props) {
  const term = entry?.term ?? ''

  const actions = (
    <div class="flex flex-col gap-2 sm:flex-row sm:justify-end">
      <button
        type="button"
        onClick={onReviewLater}
        class="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-base-200 px-4 text-[12px] font-medium text-base-content/70 transition hover:text-base-content"
      >
        <BookOpen class="h-3.5 w-3.5" aria-hidden="true" />
        {tAction(stage, 'reviewLater')}
      </button>
      <button
        type="button"
        onClick={known ? onForget : onMarkKnown}
        class={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-[12px] font-medium transition ${
          known
            ? 'bg-base-200 text-base-content/60 hover:text-base-content'
            : 'bg-accent text-accent-content hover:opacity-90'
        }`}
      >
        {known ? (
          <RotateCcw class="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Check class="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {known ? tAction(stage, 'forgetWord') : tAction(stage, 'gotIt')}
      </button>
    </div>
  )

  return (
    <ResponsiveDialog
      open={Boolean(entry)}
      onClose={onClose}
      title={term}
      subtitle={entry?.es}
      icon={<BookOpen class="h-4 w-4" />}
      footer={actions}
    >
      <div class="space-y-3">
        <div class="flex items-center gap-2">
          <button
            type="button"
            data-speak={term}
            class="speak-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-base-200 px-3 text-[11px] font-medium text-base-content/60 transition hover:text-base-content"
            aria-label={`Escuchar ${term}`}
          >
            <Volume2 class="h-3.5 w-3.5" aria-hidden="true" />
            Escuchar
          </button>
          {known && (
            <span class="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-[10px] font-medium text-success">
              <Check class="h-3 w-3" aria-hidden="true" />
              {tAction(stage, 'knownWord')}
            </span>
          )}
        </div>

        {entry?.note && (
          <p class="rounded-xl bg-base-200 px-3.5 py-3 text-[12px] leading-relaxed text-base-content/65">
            {entry.note}
          </p>
        )}

        <p class="text-[11px] leading-relaxed text-base-content/45">
          {tAction(stage, 'wordKnownHint')}
        </p>
      </div>
    </ResponsiveDialog>
  )
}
