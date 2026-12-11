// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CommandPalette from './CommandPalette'

afterEach(() => {
  cleanup()
  document.body.style.overflow = ''
})

describe('CommandPalette', () => {
  it('opens with Ctrl+K, filters and navigates with Enter', () => {
    const onNavigate = vi.fn()
    render(<CommandPalette onNavigate={onNavigate} />)

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(screen.getByRole('dialog', { name: 'Buscar o ir a' })).toBeTruthy()

    const input = screen.getByRole('textbox', { name: 'Buscar o ir a' })
    fireEvent.input(input, { target: { value: 'practica' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(onNavigate).toHaveBeenCalledWith('/practice.html')
  })

  it('closes with Escape and restores scrolling', () => {
    render(<CommandPalette onNavigate={vi.fn()} />)
    fireEvent.keyDown(window, { key: 'k', metaKey: true })
    expect(document.body.style.overflow).toBe('hidden')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.body.style.overflow).toBe('')
  })

  it('runs a learning action', () => {
    const onNavigate = vi.fn()
    render(<CommandPalette onNavigate={onNavigate} />)
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    fireEvent.input(screen.getByRole('textbox'), { target: { value: 'entrevista' } })
    fireEvent.click(screen.getByText('Simulacro de entrevista'))
    expect(onNavigate).toHaveBeenCalledWith('/practice.html?mode=interview')
  })
})
