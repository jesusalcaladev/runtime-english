import { cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createDefaultState, type PhrasebookEntry } from '../../lib/progress'

const mocks = vi.hoisted(() => ({
  entries: [] as unknown[],
}))

vi.mock('../../hooks/useDictionary', () => ({
  useDictionary: () => ({
    state: createDefaultState(),
    query: '',
    setQuery: vi.fn(),
    filter: 'all',
    setFilter: vi.fn(),
    manualEn: '',
    setManualEn: vi.fn(),
    manualEs: '',
    setManualEs: vi.fn(),
    editingId: null,
    setEditingId: vi.fn(),
    reviewMode: 'none',
    setReviewMode: vi.fn(),
    reviewIndex: 0,
    revealed: false,
    setRevealed: vi.fn(),
    reviewedCount: 0,
    setReviewQueue: vi.fn(),
    showAdd: false,
    setShowAdd: vi.fn(),
    dueEntries: [],
    filtered: mocks.entries,
    total: mocks.entries.length,
    learned: 0,
    mastered: 0,
    hard: 0,
    progressPct: 0,
    addManual: vi.fn(),
    startReview: vi.fn(),
    answerReview: vi.fn(),
    card: null,
  }),
}))

import DictionaryView from './DictionaryView'

function phrase(index: number): PhrasebookEntry {
  return {
    id: `p${index}`,
    en: `phrase ${index}`,
    es: `frase ${index}`,
    source: 'Práctica',
    addedAt: 1,
    updatedAt: 1,
    seen: 1,
    correct: 1,
    saved: true,
    box: 0,
    due: 1,
    last: 1,
    correctStreak: 1,
  }
}

afterEach(cleanup)

describe('DictionaryView', () => {
  it('renders one page of phrases and loads the next on demand', () => {
    mocks.entries = Array.from({ length: 90 }, (_, index) => phrase(index))
    render(<DictionaryView />)

    expect(screen.getByText('phrase 0')).toBeTruthy()
    expect(screen.getByText('phrase 39')).toBeTruthy()
    expect(screen.queryByText('phrase 45')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Mostrar más \(50 restantes\)/ }))
    expect(screen.getByText('phrase 45')).toBeTruthy()
  })
})
