const clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })
const date = new Intl.DateTimeFormat('es-CL', { dateStyle: 'long' })

export const formatClp = (amount: number) => clp.format(amount)
/** Accepts a full timestamp or a plain date, which is shown as that calendar day in every time zone. */
export const formatDate = (iso: string) => date.format(new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00` : iso))
const dayAndMonth = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short' })
const longDay = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })
const noon = (day: string) => new Date(`${day}T12:00:00`)
/** "5 ene" */
export const formatShortDay = (day: string) => dayAndMonth.format(noon(day)).replace(/[-.]/g, ' ').trim()
/** "lunes 5 de enero" */
export const formatLongDay = (day: string) => longDay.format(noon(day)).replace(',', '')
/** The calendar day of this device, `YYYY-MM-DD`. */
export function today(): string {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}
export const formatRatio = (ratio: number) => `${Math.round(ratio * 100)} %`
