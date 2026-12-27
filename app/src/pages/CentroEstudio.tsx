import { useState } from 'react'
import { Link } from 'react-router-dom'
import CertPicker from '../components/CertPicker'
import { unitsFor, type StudyReference, type StudyUnit } from '../content/study'
import { useCertParam } from '../hooks/useCertParam'
import type { ResolvedCert } from '../lib/activeBank'
import { domainName } from '../lib/catalog'
import { formatDate } from '../lib/format'

const hasUnits = (c: ResolvedCert) => unitsFor(c.id).length > 0

export default function CentroEstudio() {
  const { cert, list, setCert } = useCertParam(hasUnits)
  if (!cert) {
    return (
      <div className="stack narrow">
        <h1>Centro de estudio</h1>
        <p className="notice">No hay unidades de estudio disponibles.</p>
      </div>
    )
  }
  return (
    <div className="stack narrow">
      <h1>Centro de estudio</h1>
      <p className="muted">
        Resúmenes propios de Certification Practice Hub, escritos con nuestras palabras. No reproducen texto oficial de
        AWS ni de PMI. Cada unidad enlaza a documentos públicos para ampliar y a un cuestionario del mismo tema.
      </p>
      <CertPicker list={list} value={cert.id} onChange={setCert} />
      <Units key={cert.id} cert={cert} />
    </div>
  )
}

function Units({ cert }: { cert: ResolvedCert }) {
  const [domainId, setDomainId] = useState('')
  const all = unitsFor(cert.id)
  const units = domainId ? all.filter((u) => u.domainId === domainId) : all
  return (
    <>
      <div className="field">
        <label htmlFor="study-domain">Dominio</label>
        <select id="study-domain" value={domainId} onChange={(e) => setDomainId(e.target.value)}>
          <option value="">Todos los dominios</option>
          {cert.domains.map((d) => (
            <option key={d.id} value={d.id}>
              {d.id === d.name ? d.name : `${d.id} · ${d.name}`}
            </option>
          ))}
        </select>
      </div>
      <p className="muted">{units.length} unidades.</p>
      <div className="stack narrow">
        {units.map((u) => (
          <Unit key={u.id} unit={u} cert={cert} />
        ))}
      </div>
    </>
  )
}

function Unit({ unit, cert }: { unit: StudyUnit; cert: ResolvedCert }) {
  const quiz = unit.taskId
    ? `/practica?cert=${cert.id}&selection=competency&task=${encodeURIComponent(unit.taskId)}`
    : `/practica?cert=${cert.id}&selection=domain&domain=${encodeURIComponent(unit.domainId)}`
  const headingId = `unidad-${unit.id}`
  return (
    <article className="card stack" aria-labelledby={headingId}>
      <h2 id={headingId}>{unit.title}</h2>
      <p className="row">
        <span className="badge">{domainName(cert, unit.domainId)}</span>
        <span className={unit.origin === 'propio' ? 'badge badge-ok' : 'badge badge-warn'}>
          {unit.origin === 'propio' ? 'Contenido propio' : 'Contenido de terceros'}
        </span>
        <span className="muted">Revisado el {formatDate(unit.reviewedOn)}</span>
      </p>
      <p>{unit.summary}</p>
      <ul>
        {unit.keyPoints.map((k) => (
          <li key={k}>{k}</li>
        ))}
      </ul>
      <section aria-label={`Referencias de ${unit.title}`}>
        <h3>Referencias</h3>
        <ul>
          {unit.references.map((r) => (
            <Reference key={`${r.title}-${r.section ?? ''}`} reference={r} />
          ))}
        </ul>
      </section>
      <div>
        {cert.bankId !== null ? (
          <Link className="btn btn-primary" to={quiz}>
            Practicar este tema
            <span className="visually-hidden">: {unit.title}</span>
          </Link>
        ) : (
          <>
            <button type="button" className="btn btn-primary" disabled aria-describedby={`sin-banco-${unit.id}`}>
              Practicar este tema
              <span className="visually-hidden">: {unit.title}</span>
            </button>
            <p id={`sin-banco-${unit.id}`} className="muted">
              Banco en preparación: no hay preguntas activas para practicar este tema.
            </p>
          </>
        )}
      </div>
    </article>
  )
}

function Reference({ reference: r }: { reference: StudyReference }) {
  return (
    <li>
      <a href={r.url} target="_blank" rel="noopener noreferrer">
        {r.title}
        <span className="visually-hidden"> (se abre en una pestaña nueva)</span>
      </a>
      . {r.publisher}
      {r.section ? `, ${r.section}` : ''}. Página: Sin datos.
      {r.reviewStatus === 'pendiente-revision-humana' && (
        <span className="muted"> La relación con este tema está pendiente de revisión humana.</span>
      )}
    </li>
  )
}
