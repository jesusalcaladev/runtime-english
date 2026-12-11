// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { afterEach, describe, expect, it } from 'vitest'
import type { InterviewPrompt } from '../../lib/interviewSim'
import InterviewSimulator from './InterviewSimulator'

const prompts: InterviewPrompt[] = Array.from({ length: 6 }, (_, index) => ({
  id: `q${index}`,
  prompt: `Tell me about a time you handled incident ${index}.`,
  type: 'write',
  sessionTitle: 'Entrevistas técnicas',
  sessionSlug: 'entrevistas-tecnicas',
}))

afterEach(cleanup)

describe('InterviewSimulator', () => {
  it('runs a question, accepts an answer and reports the rubric', () => {
    render(<InterviewSimulator prompts={prompts} />)

    fireEvent.click(screen.getByRole('button', { name: /Empezar simulacro/ }))
    expect(screen.getByText(/Pregunta 1 \/ 5/)).toBeTruthy()

    fireEvent.input(screen.getByRole('textbox', { name: 'Tu respuesta' }), {
      target: {
        value:
          'Last month I fixed the API cache. As a result, latency dropped 40% and the error rate improved.',
      },
    })
    fireEvent.click(screen.getByRole('button', { name: /Enviar respuesta/ }))
    expect(screen.getByText(/Pregunta 2 \/ 5/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Terminar ahora/ }))
    expect(screen.getByText('Informe del simulacro')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Repetir simulacro/ })).toBeTruthy()
  })

  it('disables the start when there are no prompts', () => {
    render(<InterviewSimulator prompts={[]} />)
    expect(screen.getByRole('button', { name: /Empezar simulacro/ }).hasAttribute('disabled')).toBe(
      true,
    )
  })
})
