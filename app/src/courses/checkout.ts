import { coursesConfig } from './config'

const WEBPAY_HOSTS = new Set(['webpay3g.transbank.cl', 'webpay3gint.transbank.cl'])

/** The payment page must be Transbank's, or the simulated gateway of the configured API. */
export function isPaymentUrl(raw: string, apiUrl: string | null = coursesConfig.apiUrl): boolean {
  try {
    const url = new URL(raw)
    if (url.protocol === 'https:' && WEBPAY_HOSTS.has(url.hostname)) return true
    return apiUrl !== null && url.origin === new URL(apiUrl).origin
  } catch {
    return false
  }
}

/** Webpay Plus expects a form POST with token_ws. */
export function goToPayment(url: string, token: string): void {
  if (!isPaymentUrl(url)) throw new Error('La dirección de pago recibida no es válida. No se realizó ningún cobro.')
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = url
  const input = document.createElement('input')
  input.type = 'hidden'
  input.name = 'token_ws'
  input.value = token
  form.append(input)
  document.body.append(form)
  form.submit()
}
