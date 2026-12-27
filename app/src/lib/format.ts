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

/** Largest hundred below a big bank ("más de 900" for 912), so the claim stays true as it changes; null for small banks. */
export function roundHundreds(total: number): number | null {
  return total > 500 ? Math.floor((total - 1) / 100) * 100 : null
}

/** "+900" for a big bank, the exact number otherwise. */
export function bankFigure(total: number): string {
  const hundreds = roundHundreds(total)
  return hundreds === null ? total.toLocaleString('es-CL') : `+${hundreds.toLocaleString('es-CL')}`
}

/** "más de 900 preguntas para practicar", or the exact number for a small bank. */
export function bankPhrase(total: number): string {
  const hundreds = roundHundreds(total)
  const amount = hundreds === null ? total.toLocaleString('es-CL') : `más de ${hundreds.toLocaleString('es-CL')}`
  return `${amount} preguntas para practicar`
}

export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)
