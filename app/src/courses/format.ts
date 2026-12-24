const clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })
const date = new Intl.DateTimeFormat('es-CL', { dateStyle: 'long' })

export const formatClp = (amount: number) => clp.format(amount)
/** Accepts a full timestamp or a plain date, which is shown as that calendar day in every time zone. */
export const formatDate = (iso: string) => date.format(new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00` : iso))
export const formatRatio = (ratio: number) => `${Math.round(ratio * 100)} %`
