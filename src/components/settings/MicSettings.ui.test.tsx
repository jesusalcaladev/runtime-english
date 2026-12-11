// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  setEngine: vi.fn(),
  setModel: vi.fn(),
  loadLocalAsr: vi.fn(async () => true),
  recognizeOnce: vi.fn(async () => ({
    transcript: 'hello world',
    confidence: 1,
    supported: true,
  })),
}))

vi.mock('../../lib/speech', () => ({
  getLocalAsrStatus: () => ({ state: 'idle', progress: 0, message: '' }),
  subscribeLocalAsrStatus: () => () => {},
  getMicrophonePermissionStatus: async () => 'granted',
  isBraveBrowser: () => true,
  isSpeechRecognitionSupported: () => true,
  loadLocalAsr: mocks.loadLocalAsr,
  localAsrSupported: () => true,
  recognizeOnce: mocks.recognizeOnce,
}))

vi.mock('../../lib/speech/sttSettings', () => ({
  getSttEngine: () => 'system',
  getLocalAsrModel: () => 'tiny',
  setSttEngine: mocks.setEngine,
  setLocalAsrModel: mocks.setModel,
}))

import MicSettings from './MicSettings'

afterEach(() => {
  cleanup()
  mocks.setEngine.mockClear()
  mocks.setModel.mockClear()
  mocks.loadLocalAsr.mockClear()
  mocks.recognizeOnce.mockClear()
})

describe('MicSettings', () => {
  it('shows the engine, the capability rows and the Brave warning', async () => {
    render(<MicSettings />)
    expect(screen.getByText('Reconocimiento de voz')).toBeTruthy()
    expect(screen.getAllByText(/Brave no incluye/).length).toBeGreaterThan(0)
    expect(await screen.findByText('Concedido')).toBeTruthy()
  })

  it('switches to the local engine and prepares the model', () => {
    render(<MicSettings />)
    fireEvent.click(screen.getByRole('button', { name: 'Local' }))
    expect(mocks.setEngine).toHaveBeenCalledWith('local')

    fireEvent.click(screen.getByRole('button', { name: /Preparar/ }))
    expect(mocks.loadLocalAsr).toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Preciso' }))
    expect(mocks.setModel).toHaveBeenCalledWith('base')
  })

  it('tests the microphone with the chosen engine', async () => {
    render(<MicSettings />)
    fireEvent.click(screen.getByRole('button', { name: /Probar micrófono/ }))
    expect(await screen.findByText(/Detectado: “hello world”/)).toBeTruthy()
    expect(mocks.recognizeOnce).toHaveBeenCalledWith('en-US', 8000, undefined, {
      engine: 'system',
    })
  })
})
