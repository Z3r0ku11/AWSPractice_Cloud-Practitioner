import { certifications, type CertificationConfig } from '../certifications'
import { useResolvedCerts } from '../hooks/useResolvedCerts'
import { formatDateTime, formatPercent, NO_DATA } from '../lib/format'
import { LEGACY_BANK_LABEL, loadProgress } from '../services/storage'
import type { SessionSummary } from '../types/progress'

interface Row {
  cert: CertificationConfig
  h: SessionSummary
  /** Label of the bank the session belongs to. */
  bank: string
  legacy: boolean
}

export default function Historial() {
  const resolved = useResolvedCerts()
  // Legacy sessions (unscoped keys, previous inactive banks) are listed apart and labelled; they are never
  // mixed into the statistics of the active banks.
  const legacy: Row[] = certifications.flatMap((cert) =>
    loadProgress(cert.id).history.map((h) => ({ cert, h, bank: LEGACY_BANK_LABEL, legacy: true })),
  )
  const current: Row[] = resolved.certs.flatMap((cert) =>
    cert.scope
      ? loadProgress(cert.id, undefined, cert.scope).history.map((h) => ({ cert, h, bank: cert.scope as string, legacy: false }))
      : [],
  )
  const rows = [...current, ...legacy].sort((a, b) => Date.parse(b.h.finishedAt) - Date.parse(a.h.finishedAt))
  return (
    <div className="stack">
      <h1>Historial</h1>
      {rows.length === 0 ? (
        <p className="notice">{NO_DATA}: todavía no hay sesiones finalizadas.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Fecha</th>
                <th scope="col">Certificación</th>
                <th scope="col">Banco</th>
                <th scope="col">Modo</th>
                <th scope="col">Respondidas</th>
                <th scope="col">Correctas</th>
                <th scope="col">Porcentaje de aciertos</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ cert, h, bank, legacy: isLegacy }) => (
                <tr key={`${cert.id}-${isLegacy ? 'legacy' : bank}-${h.id}`}>
                  <td>{formatDateTime(h.finishedAt)}</td>
                  <td>{cert.code}</td>
                  <td>{bank}</td>
                  <td>{h.mode === 'mock' ? 'Simulacro' : 'Práctica'}</td>
                  <td>
                    {h.answered} de {h.total}
                  </td>
                  <td>{h.correct}</td>
                  <td>{formatPercent(h.percent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted">
        Los porcentajes son un porcentaje de aciertos, no es una puntuación oficial. Las sesiones de «{LEGACY_BANK_LABEL}»
        se conservan solo como historial y no cuentan en las estadísticas de los bancos nuevos.
      </p>
    </div>
  )
}
