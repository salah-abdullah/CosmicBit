import { ref } from 'vue'

// Shared by the global error handler in main.ts (writes) and App.vue (shows the message)
const hasUnexpectedError = ref(false)

/**
 * Log an error nobody caught and ask the UI to show a friendly message.
 * The details stay in the console; users never see the message or stack trace.
 */
export function reportUnexpectedError(error: unknown, info?: string) {
  console.error('Unexpected error', info ?? '', error)
  hasUnexpectedError.value = true
}

export function useAppError() {
  return { hasUnexpectedError }
}
