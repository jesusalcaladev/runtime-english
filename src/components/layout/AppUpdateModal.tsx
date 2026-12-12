import { ArrowRight, Download, RefreshCw } from 'lucide-preact'
import { useState } from 'preact/hooks'
import { type AppUpdateInfo, formatApkSize, openAppUpdateDownload } from '../../lib/appUpdate'
import ResponsiveDialog from '../ui/ResponsiveDialog'

interface AppUpdateModalProps {
  open: boolean
  update: AppUpdateInfo | null
  onDismiss: () => void
}

/** Modal replacement for the old bottom banner that announced a newer APK. */
export default function AppUpdateModal({ open, update, onDismiss }: AppUpdateModalProps) {
  const [busy, setBusy] = useState(false)

  if (!update) return null

  const onUpdate = async () => {
    setBusy(true)
    try {
      await openAppUpdateDownload(update.apkUrl)
    } finally {
      // Keep the modal visible in case the user comes back without installing.
      setBusy(false)
    }
  }

  const updateLabel = busy ? 'Abriendo…' : 'Descargar APK'

  const desktopFooter = (
    <div class="flex flex-row-reverse gap-2">
      <button
        type="button"
        onClick={() => void onUpdate()}
        disabled={busy}
        class="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-accent text-sm font-semibold text-accent-content transition hover:opacity-90 disabled:opacity-60"
      >
        <Download class="h-4 w-4" />
        {updateLabel}
      </button>
      {!update.mandatory && (
        <button
          type="button"
          onClick={onDismiss}
          class="h-11 flex-1 rounded-2xl bg-base-200 text-sm font-medium text-base-content/70 transition hover:bg-base-300 hover:text-base-content"
        >
          Ahora no
        </button>
      )}
    </div>
  )

  // On phones the primary action owns the whole width and "Ahora no" is a quiet
  // text button underneath, so the sheet stays clean and thumb-friendly.
  const sheetFooter = (
    <div class="flex flex-col items-stretch gap-1">
      <button
        type="button"
        onClick={() => void onUpdate()}
        disabled={busy}
        class="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-accent text-sm font-semibold text-accent-content transition active:scale-[0.99] disabled:opacity-60"
      >
        <Download class="h-4 w-4" />
        {updateLabel}
      </button>
      {!update.mandatory && (
        <button
          type="button"
          onClick={onDismiss}
          class="h-11 w-full text-sm font-medium text-base-content/45"
        >
          Ahora no
        </button>
      )}
    </div>
  )

  return (
    <ResponsiveDialog
      open={open}
      onClose={onDismiss}
      dismissible={!update.mandatory}
      title={update.title}
      subtitle={`Versión ${update.latestVersionName} (build ${update.latestBuild})`}
      icon={<RefreshCw class="h-5 w-5" />}
      footer={desktopFooter}
      sheetFooter={sheetFooter}
    >
      <div class="rounded-xl bg-base-200/70 p-3.5">
        <p class="text-[12px] leading-relaxed text-base-content/80">{update.notes}</p>
      </div>

      <div class="mt-3 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
        <span class="rounded-full bg-base-200 px-2.5 py-1 text-base-content/50">
          Instalada {update.currentVersionName} · {update.currentBuild}
        </span>
        <ArrowRight class="h-3 w-3 text-base-content/30" aria-hidden="true" />
        <span class="rounded-full bg-accent/12 px-2.5 py-1 font-medium text-accent">
          Nueva {update.latestVersionName} · {update.latestBuild}
        </span>
        {update.mandatory && (
          <span class="rounded-full bg-warning/12 px-2 py-1 text-[9px] font-medium text-warning">
            Obligatoria
          </span>
        )}
      </div>

      <ol class="mt-3 space-y-1.5 text-[11px] leading-relaxed text-base-content/55">
        <li>
          1. Toca “Descargar APK”
          {formatApkSize(update.sizeBytes) ? ` (${formatApkSize(update.sizeBytes)})` : ''} y espera
          a que termine la descarga.
        </li>
        <li>2. Abre el archivo descargado; si Android lo pide, permite instalar esta app.</li>
        <li>3. Toca “Instalar”: se actualiza la app y se conserva tu progreso.</li>
      </ol>
    </ResponsiveDialog>
  )
}
