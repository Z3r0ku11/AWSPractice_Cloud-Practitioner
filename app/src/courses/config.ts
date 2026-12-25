/**
 * Build-time configuration of the Courses section. Nothing here is secret: Vite inlines it in the bundle.
 * Without VITE_COURSES_API_URL the section only shows the public course outlines (enrolment closed).
 */
export interface CoursesConfig {
  /** Base URL of the courses API, without a trailing slash. null: the section is not connected. */
  apiUrl: string | null
  /** Cognito Hosted UI. null: not configured. */
  cognito: { domain: string; clientId: string } | null
  /** Simulated local sign-in. Only honoured when the API runs on this machine. */
  simulatedLogin: boolean
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

export function parseBaseUrl(raw: string | undefined): string | null {
  if (!raw) return null
  try {
    const url = new URL(raw)
    const local = LOCAL_HOSTS.has(url.hostname)
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) return null
    return (url.origin + url.pathname).replace(/\/+$/, '')
  } catch {
    return null
  }
}

export function readConfig(env: Record<string, string | undefined>): CoursesConfig {
  const apiUrl = parseBaseUrl(env.VITE_COURSES_API_URL)
  const domain = parseBaseUrl(env.VITE_COGNITO_DOMAIN)
  const clientId = env.VITE_COGNITO_CLIENT_ID
  return {
    apiUrl,
    cognito: domain && clientId ? { domain, clientId } : null,
    simulatedLogin:
      env.VITE_COURSES_SIMULATED_LOGIN === '1' && apiUrl !== null && LOCAL_HOSTS.has(new URL(apiUrl).hostname),
  }
}

export const coursesConfig: CoursesConfig = readConfig(import.meta.env as Record<string, string | undefined>)

/** Only a local copy can have the official logos (see localLogos.ts); the published site never asks for them. */
export const isLocalCopy = (hostname: string) => hostname === 'localhost' || hostname === '127.0.0.1'
