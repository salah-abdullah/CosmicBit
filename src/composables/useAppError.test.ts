import { afterEach, describe, expect, it, vi } from 'vitest'
import { reportUnexpectedError, useAppError } from './useAppError'

describe('useAppError', () => {
  afterEach(() => {
    useAppError().dismissUnexpectedError()
    vi.restoreAllMocks()
  })

  it('logs the error and raises the flag the UI listens to', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const error = new Error('boom')

    expect(useAppError().hasUnexpectedError.value).toBe(false)
    reportUnexpectedError(error, 'render function')

    expect(useAppError().hasUnexpectedError.value).toBe(true)
    expect(spy).toHaveBeenCalledWith('Unexpected error', 'render function', error)
  })

  it('dismisses the message through the action, not by writing the flag', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    reportUnexpectedError(new Error('boom'))
    const { hasUnexpectedError, dismissUnexpectedError } = useAppError()

    dismissUnexpectedError()

    expect(hasUnexpectedError.value).toBe(false)
  })
})
