import { cleanup, render, screen } from '@testing-library/preact'
import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ path: '/' }))

vi.mock('../../hooks/useSidebarNav', () => ({
  useSidebarNav: () => ({ path: mocks.path }),
}))

import MobileTabBar from './MobileTabBar'

afterEach(cleanup)

describe('MobileTabBar', () => {
  it('marks the active destination', () => {
    mocks.path = '/'
    render(<MobileTabBar />)
    expect(screen.getByRole('link', { name: /Inicio/ }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: /Práctica/ }).getAttribute('aria-current')).toBeNull()
  })

  it('follows the current path', () => {
    mocks.path = '/practice.html'
    render(<MobileTabBar />)
    expect(screen.getByRole('link', { name: /Práctica/ }).getAttribute('aria-current')).toBe('page')
  })

  it('stays out of the way during a lesson', () => {
    mocks.path = '/session/verbos-reyes.html'
    const { container } = render(<MobileTabBar />)
    expect(container.querySelector('nav')).toBeNull()
  })
})
