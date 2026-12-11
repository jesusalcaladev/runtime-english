// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  supported: true,
  brave: true,
  onRetry: vi.fn(),
}))

vi.mock('../../../lib/speech', () => ({
  getLocalAsrStatus: () => ({ state: 'idle', progress: 0, message: '' }),
  subscribeLocalAsrStatus: () => () => {},
  localAsrSupported: () => mocks.supported,
  isBraveBrowser: () => mocks.brave,
}))

import MicLocalFallback from './MicLocalFallback'

afterEach(() => {
  cleanup()
  mocks.supported = true
  mocks.brave = true
})

describe('MicLocalFallback', () => {
  it('offers the local engine on Brave and retries', () => {
    const onRetry = vi.fn()
    render(<MicLocalFallback onRetry={onRetry} />)
    expect(screen.getByText(/Brave no incluye/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Transcribir en local/ }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('hides when the local engine cannot run', () => {
    mocks.supported = false
    const { container } = render(<MicLocalFallback onRetry={vi.fn()} />)
    expect(container.textContent).toBe('')
  })

  it('hides for unrelated errors', () => {
    const { container } = render(
      <MicLocalFallback error="Permiso de micrófono denegado." onRetry={vi.fn()} />,
    )
    expect(container.textContent).toBe('')
  })
})
