export const NO_DATA = 'Sin datos'

/** Percent (0 to 100) or null. null is shown as "Sin datos", never as 0. */
export function formatPercent(value: number | null): string {
  return value === null ? NO_DATA : `${Math.round(value)} %`
}

export function formatCount(value: number | null): string {
  return value === null ? NO_DATA : String(value)
}

export const PERCENT_DISCLAIMER = 'porcentaje de aciertos, no es una puntuación oficial'

export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? NO_DATA
    : d.toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' })
}

/** Calendar date (yyyy-mm-dd) in Spanish, independent of the viewer's time zone. */
export function formatDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`)
  return Number.isNaN(d.getTime()) ? NO_DATA : d.toLocaleDateString('es', { dateStyle: 'long', timeZone: 'UTC' })
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const mm = String(Math.floor(s / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `${mm}:${ss}`
}
