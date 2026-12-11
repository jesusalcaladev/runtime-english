import { cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createDefaultState } from '../../lib/progress'

vi.mock('../../lib/useProgress', () => ({
  useProgress: () => createDefaultState(),
}))

import OnboardingCard from './OnboardingCard'

afterEach(cleanup)

describe('OnboardingCard', () => {
  it('walks through the diagnostic to the interactive sample', () => {
    render(<OnboardingCard compact />)

    fireEvent.click(screen.getByRole('button', { name: /Continuar/ }))

    for (let question = 0; question < 4; question += 1) {
      const option = document.querySelector<HTMLButtonElement>(`[data-diag-option="${question}"]`)
      expect(option).not.toBeNull()
      fireEvent.click(option as HTMLButtonElement)
    }
    fireEvent.click(screen.getByRole('button', { name: /Continuar/ }))

    // Goal step (default is the full path), then the sample question.
    fireEvent.click(screen.getByRole('button', { name: /Probar un ejercicio/ }))
    expect(screen.getByText(/race condition/)).toBeTruthy()

    fireEvent.click(
      screen.getByRole('button', { name: 'Que dos procesos podrían pisarse los datos' }),
    )
    expect(screen.getByText(/se protege con locks/)).toBeTruthy()

    // The plan opens only after trying the sample.
    fireEvent.click(screen.getByRole('button', { name: /Ver mi plan/ }))
    expect(screen.getByText('Tu plan personalizado')).toBeTruthy()
  })
})
