import { cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DialogueBranchExercise } from '../../../lib/types'
import DialogueBranchInput from './DialogueBranchInput'

const exercise: DialogueBranchExercise = {
  id: 'branch-2',
  type: 'dialogue-branch',
  prompt: '¿Qué dices?',
  steps: [
    {
      speaker: 'Maya',
      line: 'Any blockers?',
      choices: [{ en: 'Yes, the token.', correct: true, feedback: 'ok' }],
    },
    {
      speaker: 'Maya',
      line: 'Can you unblock it?',
      choices: [{ en: 'I will ask for a new one.', correct: true, feedback: 'ok' }],
    },
  ],
  explanation: 'fin',
}

afterEach(cleanup)

describe('DialogueBranchInput', () => {
  it('keeps the conversation history after advancing', () => {
    const onPickedChange = vi.fn()
    const props = {
      exercise,
      disabled: false,
      showErrors: false,
      onPickedChange,
      onInteraction: vi.fn(),
    }
    const { rerender } = render(<DialogueBranchInput {...props} picked={[]} />)

    fireEvent.click(screen.getByText('Yes, the token.'))
    expect(onPickedChange).toHaveBeenCalledWith([0])

    // The parent owns the picked array: apply it and move to the next step.
    rerender(<DialogueBranchInput {...props} picked={[0]} />)
    fireEvent.click(screen.getByRole('button', { name: /Siguiente|Next/ }))

    expect(screen.getByText(/Maya:/)).toBeTruthy()
    expect(screen.getByText(/Tú: Yes, the token\./)).toBeTruthy()
  })
})
