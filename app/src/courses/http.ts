import { coursesConfig } from './config'
import { getToken, setToken } from './session'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT'
  body?: unknown
}

async function send(path: string, { method = 'GET', body }: RequestOptions): Promise<Response> {
  if (!coursesConfig.apiUrl) throw new ApiError(0, 'NOT_CONFIGURED', 'La sección de cursos aún no está conectada.')
  const token = getToken()
  const headers: Record<string, string> = {}
  if (token) headers.authorization = `Bearer ${token}`
  if (body !== undefined) headers['content-type'] = 'application/json'
  let response: Response
  try {
    response = await fetch(coursesConfig.apiUrl + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'NETWORK', 'No se pudo conectar con el servicio de cursos. Revisa tu conexión e inténtalo de nuevo.')
  }
  if (response.ok) return response
  // An expired or rejected token is dropped, so the page asks to sign in again.
  if (response.status === 401 && token && getToken() === token) setToken(null)
  const payload = (await response.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null
  throw new ApiError(
    response.status,
    payload?.error?.code ?? 'ERROR',
    payload?.error?.message ?? `El servicio de cursos respondió con un error (${response.status}).`,
  )
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return (await (await send(path, options)).json()) as T
}

export async function requestBlob(path: string): Promise<Blob> {
  return (await send(path, {})).blob()
}
