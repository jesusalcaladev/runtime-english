// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { localAsrSupported, resampleTo16k } from './localAsr'

describe('local ASR', () => {
  it('resamples audio to 16 kHz', () => {
    const input = new Float32Array([0, 1, 2, 3])
    expect(resampleTo16k(input, 16_000)).toBe(input)
    expect([...resampleTo16k(input, 32_000)]).toEqual([0, 2])
    expect(resampleTo16k(new Float32Array(0), 44_100).length).toBe(0)
  })

  it('needs MediaRecorder and getUserMedia', () => {
    Object.defineProperty(window, 'MediaRecorder', {
      value: class {},
      configurable: true,
    })
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: () => undefined },
      configurable: true,
    })
    expect(localAsrSupported()).toBe(true)
  })
})
