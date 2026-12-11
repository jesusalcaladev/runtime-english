// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { afterEach, describe, expect, it } from 'vitest'
import StandupDrill from './StandupDrill'

afterEach(cleanup)

describe('StandupDrill', () => {
  it('checks the three sections and gives feedback', () => {
    render(<StandupDrill />)
    fireEvent.input(screen.getByRole('textbox', { name: 'Tu standup' }), {
      target: { value: 'Yesterday I fixed a bug. Today I will write tests.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Revisar standup/ }))

    expect(screen.getByText('Resultado')).toBeTruthy()
    expect(screen.getAllByText(/Bloqueos/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Cierra con bloqueos/)).toBeTruthy()
    expect(screen.getByText(/Yesterday I shipped the login fix/)).toBeTruthy()
  })

  it('disables the review button without text', () => {
    render(<StandupDrill />)
    expect(screen.getByRole('button', { name: /Revisar standup/ }).hasAttribute('disabled')).toBe(
      true,
    )
  })
})
