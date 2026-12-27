import { useState, type ChangeEvent } from 'react'
import BankInPreparation from '../components/BankInPreparation'
import { useResolvedCerts } from '../hooks/useResolvedCerts'
import type { ResolvedCert } from '../lib/activeBank'
import { formatDateTime, NO_DATA } from '../lib/format'
import { exportProgress, importProgress, loadProgress } from '../services/storage'

/** Import files are untrusted; refuse anything larger than this before reading it. */
const MAX_IMPORT_BYTES = 5 * 1024 * 1024

type Message = { kind: 'ok' | 'error'; text: string } | null

export default function Progreso() {
  const resolved = useResolvedCerts()
  const available = resolved.certs.filter((c) => c.bankId !== null)
  if (resolved.status === 'loading') return <p role="status">Cargando catálogo…</p>
  if (resolved.status === 'error') {
    return (
      <p role="alert" className="notice notice-bad">
        No se pudieron cargar los conteos del catálogo: {resolved.message}
      </p>
    )
  }
  if (available.length === 0) {
    return (
      <div className="stack narrow">
        <h1>Mi progreso</h1>
        <BankInPreparation action="Exportar progreso" />
        <p className="muted">Los resultados de los bancos anteriores (inactivos) están en Historial.</p>
      </div>
    )
  }
  return <ProgresoView available={available} />
}

function ProgresoView({ available }: { available: ResolvedCert[] }) {
  const [certId, setCertId] = useState(available[0].id)
  const scope = (available.find((c) => c.id === certId) ?? available[0]).scope
  const [message, setMessage] = useState<Message>(null)
  const [, setVersion] = useState(0)

  // bumping state forces a re-read of LocalStorage after an import.
  const progress = loadProgress(certId, undefined, scope)
  const answered = Object.keys(progress.stats).length
  const last = progress.history.at(-1)

  const doExport = () => {
    const blob = new Blob([exportProgress(certId, undefined, undefined, scope)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cph-${certId}-progreso.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    setMessage({ kind: 'ok', text: 'Progreso exportado.' })
  }

  const doImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (file.size > MAX_IMPORT_BYTES) {
      setMessage({ kind: 'error', text: 'El archivo supera el tamaño máximo permitido (5 MB).' })
      return
    }
    const result = importProgress(await file.text(), certId, undefined, scope)
    if (result.ok) {
      setVersion((v) => v + 1)
      setMessage({ kind: 'ok', text: 'Progreso importado correctamente.' })
    } else {
      setMessage({ kind: 'error', text: `No se importó nada: ${result.error}.` })
    }
  }

  return (
    <div className="stack narrow">
      <h1>Mi progreso</h1>
      <div className="field">
        <label htmlFor="cert">Certificación</label>
        <select
          id="cert"
          value={certId}
          onChange={(e) => {
            setCertId(e.target.value)
            setMessage(null)
          }}
        >
          {available.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}
            </option>
          ))}
        </select>
      </div>

      <section className="card" aria-label="Resumen guardado">
        <p>Preguntas respondidas: {answered > 0 ? answered : NO_DATA}</p>
        <p>Sesiones finalizadas: {progress.history.length > 0 ? progress.history.length : NO_DATA}</p>
        <p>Última sesión: {last ? formatDateTime(last.finishedAt) : NO_DATA}</p>
        <p className="muted">
          El progreso se guarda solo en este navegador. Exporta un archivo para conservarlo o moverlo a otro equipo.
        </p>
      </section>

      <section className="card stack" aria-label="Exportar e importar">
        <div>
          <button type="button" className="btn btn-primary" onClick={doExport}>
            Exportar progreso
          </button>
        </div>
        <div className="field">
          <label htmlFor="import">Importar progreso (archivo JSON de {certId})</label>
          <input id="import" type="file" accept="application/json,.json" onChange={doImport} />
        </div>
        {message && (
          <p role="status" className={`notice ${message.kind === 'ok' ? 'notice-ok' : 'notice-bad'}`}>
            {message.text}
          </p>
        )}
      </section>
    </div>
  )
}

