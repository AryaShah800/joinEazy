// An unset or empty VITE_API_URL (the Docker build) means same-origin /api, which nginx or the Vite proxy forwards.
const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')
const TOKEN_KEY = 'joineazy.token'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: Record<string, string[] | undefined>

  constructor(status: number, code: string, message: string, details?: Record<string, string[] | undefined>) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }

  fieldError(field: string) {
    return this.details?.[field]?.[0]
  }
}

export const tokenStore = {
  key: TOKEN_KEY,
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

let onUnauthorized: (() => void) | null = null
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'

export async function apiFetch<T>(path: string, options: { method?: Method; body?: unknown; keepalive?: boolean } = {}): Promise<T> {
  const token = tokenStore.get()
  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      keepalive: options.keepalive,
      headers: {
        ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection and try again.')
  }

  if (response.status === 204) return undefined as T

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const error = payload?.error
    // A late answer to a session that has already ended must not sign out the next one.
    if (response.status === 401 && token && token === tokenStore.get()) onUnauthorized?.()
    // A 5xx without our error body comes from a proxy (Vite, nginx, Vercel) when the API itself is down.
    const fallback =
      response.status >= 500 ? 'The server is unavailable right now. Please try again in a moment.' : `Request failed (${response.status}).`
    throw new ApiError(response.status, error?.code ?? 'UNKNOWN_ERROR', error?.message ?? fallback, error?.details)
  }
  return payload as T
}
