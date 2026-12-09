import { cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SlangEntry } from '../../lib/types'

const mocks = vi.hoisted(() => ({
  state: { savedSlang: [] as string[] },
}))

vi.mock('../../lib/useProgress', () => ({
  useProgress: () => mocks.state,
}))

import SlangExplorer from './SlangExplorer'

function entry(index: number): SlangEntry {
  return {
    id: `s${index}`,
    term: `slang-${index}`,
    category: 'dev',
    register: 'casual',
    status: 'consolidado',
    meaningEs: `significado ${index}`,
    meaningEn: `meaning ${index}`,
    example: `Example ${index}.`,
    exampleEs: `Ejemplo ${index}.`,
    updated: '2026-01-01',
  }
}

afterEach(cleanup)

describe('SlangExplorer', () => {
  it('renders a page of terms and loads the next on demand', () => {
    render(<SlangExplorer entries={Array.from({ length: 120 }, (_, index) => entry(index))} />)

    expect(screen.getByText('slang-0')).toBeTruthy()
    expect(screen.getByText('slang-49')).toBeTruthy()
    expect(screen.queryByText('slang-55')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Mostrar más \(70 restantes\)/ }))
    expect(screen.getByText('slang-55')).toBeTruthy()
  })
})
