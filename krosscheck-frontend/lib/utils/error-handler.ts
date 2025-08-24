export class ApiError extends Error {
  public status?: number
  public code?: string

  constructor(message: string, status?: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code

    Object.setPrototypeOf(this, ApiError.prototype) // fix prototype
  }
}

interface ApiErrorResponse {
  response?: {
    data?: { message?: string; code?: string }
    status?: number
  }
  request?: unknown
  message?: string
}

interface NormalizedApiError {
  success: false
  message: string
  status?: number
  code?: string
}

/**
 * Normalize any API error into a consistent shape
 */
export const handleApiError = (
  error: unknown,
  fallbackMessage = 'An unexpected error occurred'
): NormalizedApiError => {
  const err = error as ApiErrorResponse

  if (err.response) {
    return {
      success: false,
      message: err.response.data?.message ?? fallbackMessage,
      status: err.response.status,
      code: err.response.data?.code,
    }
  }

  if (err.request) {
    return {
      success: false,
      message: 'Network error. Please check your connection.',
    }
  }

  return {
    success: false,
    message: (err as Error)?.message ?? fallbackMessage,
  }
}
