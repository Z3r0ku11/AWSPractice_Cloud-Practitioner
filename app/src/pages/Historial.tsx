import { certifications } from '../certifications'
import { formatDateTime, formatPercent, NO_DATA } from '../lib/format'
import { loadProgress } from '../services/storage'

export default function Historial() {
  const rows = certifications
    .flatMap((c) => loadProgress(c.id).history.map((h) => ({ cert: c, h })))
    .sort((a, b) => Date.parse(b.h.finishedAt) - Date.parse(a.h.finishedAt))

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
                <th scope="col">Modo</th>
                <th scope="col">Respondidas</th>
                <th scope="col">Correctas</th>
                <th scope="col">Porcentaje de aciertos</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ cert, h }) => (
                <tr key={`${cert.id}-${h.id}`}>
                  <td>{formatDateTime(h.finishedAt)}</td>
                  <td>{cert.code}</td>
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
      <p className="muted">Los porcentajes son un porcentaje de aciertos, no es una puntuación oficial.</p>
    </div>
  )
}
