import { coursesConfig, type CoursesConfig } from './config'
import { request } from './http'
import { safeReturnPath, setToken } from './session'

/** Cognito Hosted UI with authorization code + PKCE (public client, no secret). The API verifies the ID token. */
const PENDING_KEY = 'cph:v1:courses:signin'

/** Names of the identity providers in the Cognito user pool. */
export type IdentityProvider = 'Google' | 'Microsoft'

interface Pending {
  state: string
  verifier: string
  returnTo: string
}

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

const random = () => base64Url(crypto.getRandomValues(new Uint8Array(32)))

const redirectUri = () => window.location.origin + window.location.pathname

/** With a provider, Cognito goes straight to it. Without one it shows its own page, for the local administrators. */
export async function buildSignInUrl(
  cognito: NonNullable<CoursesConfig['cognito']>,
  returnTo: string,
  provider?: IdentityProvider,
): Promise<string> {
  const pending: Pending = { state: random(), verifier: random(), returnTo: safeReturnPath(returnTo) }
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending))
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pending.verifier))
  const query = new URLSearchParams({
    response_type: 'code',
    client_id: cognito.clientId,
    redirect_uri: redirectUri(),
    scope: 'openid email profile',
    state: pending.state,
    code_challenge: base64Url(new Uint8Array(digest)),
    code_challenge_method: 'S256',
    ...(provider ? { identity_provider: provider } : {}),
  })
  return `${cognito.domain}/oauth2/authorize?${query}`
}

/**
 * Finishes the sign-in when the page was opened by Cognito (?code=…&state=…). Runs before the router starts,
 * because the hash router does not see the query string. Always leaves a clean URL.
 */
export async function completeSignIn(config: CoursesConfig = coursesConfig): Promise<void> {
  const params = new URLSearchParams(window.location.search)
  if (!config.cognito || !params.has('state') || !(params.has('code') || params.has('error'))) return
  const raw = sessionStorage.getItem(PENDING_KEY)
  sessionStorage.removeItem(PENDING_KEY)
  let target = '/ingresar?error=1'
  try {
    const pending = raw ? (JSON.parse(raw) as Pending) : null
    const code = params.get('code')
    if (pending && code && params.get('state') === pending.state) {
      const response = await fetch(`${config.cognito.domain}/oauth2/token`, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: config.cognito.clientId,
          code,
          redirect_uri: redirectUri(),
          code_verifier: pending.verifier,
        }),
      })
      const tokens = response.ok ? ((await response.json()) as { id_token?: string }) : {}
      if (tokens.id_token) {
        setToken(tokens.id_token)
        target = safeReturnPath(pending.returnTo)
      }
    }
  } catch {
    // Falls through to the sign-in page with its error message.
  }
  window.history.replaceState(null, '', `${window.location.pathname}#${target}`)
}

export async function simulatedSignIn(name: string, email: string): Promise<void> {
  const { token } = await request<{ token: string }>('/api/dev/login', {
    method: 'POST',
    body: { provider: 'google', name, email },
  })
  setToken(token)
}

export function signOut(): void {
  setToken(null)
  if (coursesConfig.cognito) {
    const query = new URLSearchParams({ client_id: coursesConfig.cognito.clientId, logout_uri: redirectUri() })
    window.location.assign(`${coursesConfig.cognito.domain}/logout?${query}`)
  }
}
