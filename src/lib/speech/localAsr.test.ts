// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { localAsrSupported, prepareAudio, resampleTo16k } from './localAsr'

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

  it('trims silence and normalizes the peak', () => {
    const input = new Float32Array(10_000)
    for (let index = 5_000; index < 6_000; index += 1) input[index] = index % 2 ? 0.5 : -0.5
    const output = prepareAudio(input)
    expect(output.length).toBeLessThan(input.length)
    expect(output.length).toBeGreaterThan(1_000)
    const peak = output.reduce((max, value) => Math.max(max, Math.abs(value)), 0)
    expect(peak).toBeCloseTo(0.9, 2)
  })

  it('returns nothing for pure silence', () => {
    expect(prepareAudio(new Float32Array(4_000)).length).toBe(0)
  })
})
