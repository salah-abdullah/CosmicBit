import { afterEach, describe, expect, it, vi } from 'vitest'
import { reportUnexpectedError, useAppError } from './useAppError'

describe('useAppError', () => {
  afterEach(() => {
    useAppError().hasUnexpectedError.value = false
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
})
