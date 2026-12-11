import { isConstrainedDevice } from './platform'
import { getLocalAsrModel, type LocalAsrModel } from './sttSettings'

/**
 * Local speech-to-text fallback (Whisper via transformers.js).
 *
 * Brave and some Linux browsers expose `SpeechRecognition` but not the network
 * speech service behind it, so recognition fails there. This engine records
 * with MediaRecorder and transcribes on-device after a one-time model download
 * (cached by transformers.js in the browser cache, like Kokoro/Piper).
 */
export type LocalAsrState = 'idle' | 'loading' | 'ready' | 'error'

export interface LocalAsrStatus {
  state: LocalAsrState
  progress: number
  message: string
}

const MODELS: Record<LocalAsrModel, string> = {
  tiny: 'Xenova/whisper-tiny.en',
  base: 'Xenova/whisper-base.en',
}
const SAMPLE_RATE = 16_000
let loadedModel: LocalAsrModel | null = null

type AsrPipeline = (audio: Float32Array) => Promise<{ text?: string } | { text?: string }[]>

let status: LocalAsrStatus = { state: 'idle', progress: 0, message: '' }
const listeners = new Set<(value: LocalAsrStatus) => void>()
let pipelinePromise: Promise<AsrPipeline | null> | null = null
let activeRecorder: MediaRecorder | null = null
let activeStream: MediaStream | null = null
let cancelCapture: (() => void) | null = null

function setStatus(patch: Partial<LocalAsrStatus>): void {
  status = { ...status, ...patch }
  for (const listener of listeners) listener(status)
}

export function getLocalAsrStatus(): LocalAsrStatus {
  return status
}

export function subscribeLocalAsrStatus(listener: (value: LocalAsrStatus) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** MediaRecorder + getUserMedia are the only hard requirements. */
export function localAsrSupported(): boolean {
  if (typeof window === 'undefined') return false
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    typeof window.MediaRecorder === 'function'
  )
}

async function loadPipeline(): Promise<AsrPipeline | null> {
  if (pipelinePromise) return pipelinePromise
  pipelinePromise = (async () => {
    setStatus({ state: 'loading', progress: 0, message: 'Preparando la voz local…' })
    try {
      const { pipeline } = await import('@huggingface/transformers')
      const instance = await pipeline('automatic-speech-recognition', MODELS[getLocalAsrModel()], {
        dtype: 'q8',
        progress_callback: (event: { status?: string; progress?: number }) => {
          if (event.status === 'progress' && typeof event.progress === 'number') {
            setStatus({ progress: Math.min(99, Math.round(event.progress)) })
          }
        },
      })
      setStatus({ state: 'ready', progress: 100, message: 'Voz local lista.' })
      return instance as unknown as AsrPipeline
    } catch {
      setStatus({ state: 'error', progress: 0, message: 'No se pudo cargar el modelo local.' })
      pipelinePromise = null
      return null
    }
  })()
  return pipelinePromise
}

/** Load (or reuse) the local model. Returns false if it cannot run here. */
export async function loadLocalAsr(): Promise<boolean> {
  if (!localAsrSupported()) return false
  const model = getLocalAsrModel()
  if (loadedModel && loadedModel !== model) {
    // A different model was chosen: drop the cached pipeline.
    pipelinePromise = null
    loadedModel = null
    setStatus({ state: 'idle', progress: 0, message: '' })
  }
  const instance = await loadPipeline()
  if (instance) loadedModel = model
  return Boolean(instance)
}

/**
 * Trim leading/trailing silence and normalize the peak so the recognizer gets
 * a clean, consistently loud clip (Whisper is sensitive to quiet input).
 */
export function prepareAudio(input: Float32Array, threshold = 0.012): Float32Array {
  if (input.length === 0) return input
  let start = 0
  let end = input.length - 1
  while (start < input.length && Math.abs(input[start]) < threshold) start += 1
  while (end > start && Math.abs(input[end]) < threshold) end -= 1
  if (start >= end) return new Float32Array(0)

  const margin = Math.round(0.08 * SAMPLE_RATE)
  const from = Math.max(0, start - margin)
  const to = Math.min(input.length, end + margin + 1)
  const slice = input.slice(from, to)
  let peak = 0
  for (const value of slice) peak = Math.max(peak, Math.abs(value))
  if (peak > 0.001) {
    const gain = Math.min(6, 0.9 / peak)
    for (let index = 0; index < slice.length; index += 1) slice[index] *= gain
  }
  return slice
}

/** Linear resampling, exported for tests (Whisper expects 16 kHz mono). */
export function resampleTo16k(input: Float32Array, sourceRate: number): Float32Array {
  if (sourceRate === SAMPLE_RATE || input.length === 0) return input
  const ratio = sourceRate / SAMPLE_RATE
  const length = Math.floor(input.length / ratio)
  const output = new Float32Array(length)
  for (let index = 0; index < length; index += 1) {
    const position = index * ratio
    const base = Math.floor(position)
    const fraction = position - base
    const first = input[base] ?? 0
    const second = input[base + 1] ?? first
    output[index] = first + (second - first) * fraction
  }
  return output
}

async function decodeAudio(blob: Blob): Promise<Float32Array | null> {
  try {
    const buffer = await blob.arrayBuffer()
    const ContextCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!ContextCtor) return null
    const context = new ContextCtor()
    const decoded = await context.decodeAudioData(buffer)
    const samples = prepareAudio(resampleTo16k(decoded.getChannelData(0), decoded.sampleRate))
    void context.close().catch(() => undefined)
    return samples
  } catch {
    return null
  }
}

function recordClip(timeoutMs: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    void (async () => {
      let stream: MediaStream
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      } catch {
        resolve(null)
        return
      }
      activeStream = stream
      const chunks: Blob[] = []
      let recorder: MediaRecorder
      try {
        recorder = new MediaRecorder(stream)
      } catch {
        stream.getTracks().forEach((track) => {
          track.stop()
        })
        resolve(null)
        return
      }
      activeRecorder = recorder
      const stopped = new Promise<void>((done) => {
        recorder.onstop = () => done()
      })
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data)
      }
      recorder.start()
      await new Promise<void>((done) => {
        const timer = window.setTimeout(done, timeoutMs)
        cancelCapture = () => {
          window.clearTimeout(timer)
          done()
        }
      })
      cancelCapture = null
      try {
        recorder.stop()
      } catch {}
      await stopped
      stream.getTracks().forEach((track) => {
        track.stop()
      })
      activeRecorder = null
      activeStream = null
      resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }) : null)
    })()
  })
}

export interface LocalTranscription {
  transcript: string
  error?: string
}

/** Record one utterance and transcribe it on-device. */
export async function transcribeLocally(timeoutMs = 15_000): Promise<LocalTranscription> {
  if (!localAsrSupported()) {
    return { transcript: '', error: 'La transcripción local no está disponible en este navegador.' }
  }
  const asr = await loadPipeline()
  if (!asr) return { transcript: '', error: status.message || 'No se pudo cargar el modelo local.' }

  const blob = await recordClip(Math.max(3_000, timeoutMs))
  if (!blob) return { transcript: '', error: 'No se pudo grabar audio. Revisa el micrófono.' }

  const audio = await decodeAudio(blob)
  if (!audio) return { transcript: '', error: 'No se pudo leer el audio grabado.' }
  if (audio.length === 0) {
    return { transcript: '', error: 'No se detectó voz. Habla más cerca del micrófono.' }
  }

  try {
    const output = await asr(audio)
    const text = Array.isArray(output) ? output[0]?.text : output?.text
    const transcript = (text ?? '').trim()
    return transcript
      ? { transcript }
      : { transcript: '', error: 'No se detectó voz. Habla más cerca del micrófono.' }
  } catch {
    return { transcript: '', error: 'No se pudo transcribir el audio.' }
  }
}

/** Cancel an in-flight recording (e.g. when the exercise changes). */
export function stopLocalCapture(): void {
  cancelCapture?.()
  try {
    activeRecorder?.stop()
  } catch {}
  activeStream?.getTracks().forEach((track) => {
    track.stop()
  })
}

/** On constrained devices the model download is opt-in only. */
export function canPrefetchLocalAsr(): boolean {
  return !isConstrainedDevice()
}
