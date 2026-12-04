import { computed, ref } from 'vue'

// Shared by the global error handler in main.ts (raises it) and App.vue (shows the message and
// dismisses it). The flag stays private: callers get a read-only view and the actions below.
const hasUnexpectedErrorState = ref(false)
const hasUnexpectedError = computed(() => hasUnexpectedErrorState.value)

/**
 * Log an error nobody caught and ask the UI to show a friendly message.
 * The details stay in the console; users never see the message or stack trace.
 */
export function reportUnexpectedError(error: unknown, info?: string) {
  console.error('Unexpected error', info ?? '', error)
  hasUnexpectedErrorState.value = true
}

export function dismissUnexpectedError() {
  hasUnexpectedErrorState.value = false
}

export function useAppError() {
  return { hasUnexpectedError, dismissUnexpectedError }
}
