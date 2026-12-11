/**
 * Speech-recognition preferences. Kept in localStorage (not in the synced
 * progress schema) because they describe the device, not the learner.
 */
export type SttEngine = 'system' | 'local'
export type LocalAsrModel = 'tiny' | 'base'

const ENGINE_KEY = 'runtimeenglish_stt_engine_v1'
const MODEL_KEY = 'runtimeenglish_stt_model_v1'

function read(key: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, value)
  } catch {}
}

export function getSttEngine(): SttEngine {
  return read(ENGINE_KEY) === 'local' ? 'local' : 'system'
}

export function setSttEngine(engine: SttEngine): void {
  write(ENGINE_KEY, engine)
}

export function getLocalAsrModel(): LocalAsrModel {
  return read(MODEL_KEY) === 'base' ? 'base' : 'tiny'
}

export function setLocalAsrModel(model: LocalAsrModel): void {
  write(MODEL_KEY, model)
}
