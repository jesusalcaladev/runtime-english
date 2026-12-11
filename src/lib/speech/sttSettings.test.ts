// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { getLocalAsrModel, getSttEngine, setLocalAsrModel, setSttEngine } from './sttSettings'

function createStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value))
    },
    clear: () => store.clear(),
  }
}

describe('speech recognition settings', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'localStorage', {
      value: createStorage(),
      configurable: true,
    })
  })

  it('defaults to the system engine and the fast model', () => {
    expect(getSttEngine()).toBe('system')
    expect(getLocalAsrModel()).toBe('tiny')
  })

  it('persists the chosen engine and model', () => {
    setSttEngine('local')
    setLocalAsrModel('base')
    expect(getSttEngine()).toBe('local')
    expect(getLocalAsrModel()).toBe('base')
    setSttEngine('system')
    expect(getSttEngine()).toBe('system')
  })

  it('ignores unknown stored values', () => {
    window.localStorage.setItem('runtimeenglish_stt_engine_v1', 'quantum')
    window.localStorage.setItem('runtimeenglish_stt_model_v1', 'huge')
    expect(getSttEngine()).toBe('system')
    expect(getLocalAsrModel()).toBe('tiny')
  })
})
