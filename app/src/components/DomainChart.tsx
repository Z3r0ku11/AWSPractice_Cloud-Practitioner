import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import type { DomainMetrics } from '../engines/analytics'

interface Props {
  domains: readonly DomainMetrics[]
}

/** Performance per domain. Domains without data are not drawn (they are listed as "Sin datos" in the table). */
export default function DomainChart({ domains }: Props) {
  const data = domains
    .filter((d) => d.metrics.performance !== null)
    .map((d) => ({ label: d.domainId, rendimiento: Math.round(d.metrics.performance as number) }))
  if (data.length === 0) return null
  const description = `Porcentaje de aciertos por dominio: ${data.map((d) => `${d.label} ${d.rendimiento} %`).join(', ')}`
  return (
    <div role="img" aria-label={description} style={{ width: '100%', height: 240 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} accessibilityLayer={false} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
          <XAxis dataKey="label" tick={{ fill: 'var(--color-text-muted)' }} />
          <YAxis domain={[0, 100]} unit=" %" width={48} tick={{ fill: 'var(--color-text-muted)' }} />
          <Bar dataKey="rendimiento" fill="var(--color-bar)" isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
