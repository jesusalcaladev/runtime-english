// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { afterEach, describe, expect, it } from 'vitest'
import ExplainBack from './ExplainBack'

afterEach(cleanup)

describe('ExplainBack', () => {
  it('marks covered concepts and lists the missing ones', () => {
    render(
      <ExplainBack concepts={[{ term: 'set up' }, { term: 'roll back' }, { term: 'deploy' }]} />,
    )
    const textarea = screen.getByRole('textbox', { name: 'Tu explicación' })
    fireEvent.input(textarea, { target: { value: 'I set up the env and deploy it.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Revisar mis ideas' }))

    expect(screen.getByText(/Cubriste 2 de 3/)).toBeTruthy()
    expect(screen.getByText(/te faltó: roll back/)).toBeTruthy()
  })

  it('hides itself with too few concepts', () => {
    const { container } = render(<ExplainBack concepts={[{ term: 'deploy' }]} />)
    expect(container.textContent).toBe('')
  })
})
