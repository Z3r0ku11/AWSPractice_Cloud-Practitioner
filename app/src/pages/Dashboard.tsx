import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import DomainChart from '../components/DomainChart'
import Emblem from '../components/Emblem'
import PagePanel from '../components/PagePanel'
import PmpInsights from '../components/PmpInsights'
import SegmentBand from '../components/SegmentBand'
import { useAccess } from '../courses/access'
import { formatDate } from '../courses/format'
import { computeDomainMetrics, computeMetrics, weakestDomains } from '../engines/analytics'
import { planExam } from '../engines/exam'
import { useBank } from '../hooks/useData'
import { useResolvedCerts } from '../hooks/useResolvedCerts'
import type { ResolvedCert } from '../lib/activeBank'
import { domainName } from '../lib/catalog'
import { formatCount, formatDateTime, formatPercent, NO_DATA, PERCENT_DISCLAIMER } from '../lib/format'
import { loadExams, loadProgress } from '../services/storage'
import NotFound from './NotFound'
import styles from './Dashboard.module.css'

export default function Dashboard() {
  const { certId = '' } = useParams()
  const resolved = useResolvedCerts()
  if (resolved.status === 'loading') return <p role="status">Cargando panel…</p>
  const cert = resolved.certs.find((c) => c.id === certId)
  if (!cert) return <NotFound />
  if (resolved.status === 'error') {
    return (
      <p role="alert" className="notice notice-bad">
        No se pudieron cargar los conteos del catálogo: {resolved.message}{' '}
        <button type="button" className="btn" onClick={resolved.retry}>
          Reintentar
        </button>
      </p>
    )
  }
  return <CertDashboard key={cert.id} cert={cert} />
}

function CertDashboard({ cert }: { cert: ResolvedCert }) {
  const certId = cert.id
  const [params] = useSearchParams()
  const bank = useBank(cert.bankId, cert.bankVersion, cert.id)
  const access = useAccess()
  // Statistics come only from the active bank scope; legacy results are shown in Historial.
  const [progress] = useState(() => loadProgress(certId, undefined, cert.scope))
  const [exams] = useState(() => loadExams(certId, undefined, cert.scope))
  if (!cert.bankId) {
    return (
      <div className="stack">
        <h1>{cert.code}</h1>
        <p className="notice">
          <strong>Banco en preparación</strong>. {NO_DATA}: no hay preguntas activas en español ni métricas todavía.
        </p>
        <button type="button" className="btn btn-primary" disabled aria-describedby="sin-contenido">
          Practicar
        </button>
        <p id="sin-contenido" className="muted">
          No se puede iniciar la práctica ni el simulacro porque no hay contenido suficiente.
        </p>
      </div>
    )
  }
  if (bank.status === 'loading') return <p role="status">Cargando panel…</p>
  if (bank.status === 'error') {
    return (
      <p role="alert" className="notice notice-bad">
        No se pudo cargar el banco de {cert.code}: {bank.message}{' '}
        <button type="button" className="btn" onClick={bank.retry}>
          Reintentar
        </button>
      </p>
    )
  }
  if (bank.status !== 'ready') return null

  const questions = bank.data.questions
  if (questions.length === 0) {
    return (
      <div className="stack">
        <h1>{cert.code}: panel</h1>
        <p role="status" className="notice">
          Banco en preparación: el banco de {cert.code} no tiene preguntas activas todavía. No hay métricas que mostrar.
        </p>
      </div>
    )
  }
  const metrics = computeMetrics(questions, progress.stats)
  const domains = computeDomainMetrics(questions, progress.stats, cert.domains)
  const weakest = weakestDomains(domains, 3)
  const history = progress.history.slice(-5).reverse()
  const examSize = cert.exam?.questionCount ?? null
  const plan = examSize === null ? null : planExam(questions, cert.domains, examSize)
  const lastExam = exams.history.at(-1)
  const query = `?cert=${cert.id}`
  const until = access.status === 'ready' ? access.practiceUntil[cert.id] : undefined

  const tiles: { label: string; value: string }[] = [
    { label: 'Cobertura', value: formatPercent(metrics.coverage) },
    { label: 'Rendimiento', value: formatPercent(metrics.performance) },
    { label: 'Dominadas', value: formatPercent(metrics.mastery) },
    { label: 'Correctas', value: formatCount(metrics.correct) },
    { label: 'Incorrectas', value: formatCount(metrics.incorrect) },
    { label: 'Por repasar', value: formatCount(metrics.toReview) },
  ]

  return (
    <div className="stack">
      {params.get('compra') === 'ok' && (
        <p role="status" className="notice notice-ok">
          Tu inscripción quedó confirmada. Ya puedes practicar.
        </p>
      )}
      <PagePanel
        title={`${cert.code}: panel`}
        emblem={<Emblem id={cert.id} />}
      >
        <p className="muted">
          {cert.name}. {bank.data.questions.length} preguntas disponibles. Los porcentajes son un{' '}
          {PERCENT_DISCLAIMER}.
        </p>
        {until && <p>Disponibles hasta el {formatDate(until)}.</p>}
        <p>
          <Link className="btn btn-primary" to={`/practica?cert=${cert.id}`}>
            Practicar
          </Link>
        </p>
        <SegmentBand
          label="Peso de cada dominio en el examen"
          unit="%"
          accent={cert.accent}
          segments={cert.domains.map((d) => ({ name: d.name, value: d.weightPercent }))}
        />
      </PagePanel>

      <section aria-labelledby="simulacro-estado">
        <h2 id="simulacro-estado">Simulacro</h2>
        {plan === null ? (
          <p className="notice">{NO_DATA}: el número de preguntas del examen no está verificado.</p>
        ) : plan.sufficient ? (
          <p className="notice notice-ok">
            Disponible: simulacro de {plan.total} preguntas con los pesos oficiales de los dominios.
          </p>
        ) : (
          <p role="status" className="notice">
            Banco insuficiente para simulacro de {plan.total} preguntas:{' '}
            {plan.shortfall
              .map((s) => `${domainName(cert, s.domainId)} tiene ${s.available} de ${s.quota} necesarias`)
              .join('; ')}
            . Puedes configurar un simulacro parcial.
          </p>
        )}
        <p>
          Último simulacro: {lastExam ? `${formatPercent(lastExam.percent)} (${PERCENT_DISCLAIMER})` : NO_DATA}.
        </p>
        <div className="row">
          <Link className="btn" to={`/simulacro${query}`}>
            {plan?.sufficient ? 'Iniciar simulacro' : 'Configurar simulacro'}
          </Link>
          <Link className="btn" to={`/centro-estudio${query}`}>
            Centro de estudio
          </Link>
          <Link className="btn" to={`/flashcards${query}`}>
            Flashcards
          </Link>
          {cert.ecoTasks && (
            <Link className="btn" to="/formulas-pmp">
              Fórmulas PMP
            </Link>
          )}
        </div>
      </section>
      <section aria-labelledby="resumen">
        <h2 id="resumen">Resumen</h2>
        <div className={styles.tiles}>
          {tiles.map((t) => (
            <div key={t.label} className="card">
              <p className={styles.value}>{t.value}</p>
              <p className="muted">{t.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="dominios">
        <h2 id="dominios">Por dominio</h2>
        {metrics.answered === 0 && <p className="notice">Sin datos: responde preguntas para ver tu progreso.</p>}
        <DomainChart domains={domains} />
        <div className="table-wrap">
          <table>
            <caption className="visually-hidden">Métricas por dominio</caption>
            <thead>
              <tr>
                <th scope="col">Dominio</th>
                <th scope="col">Preguntas</th>
                <th scope="col">Cobertura</th>
                <th scope="col">Rendimiento</th>
              </tr>
            </thead>
            <tbody>
              {domains.map((d) => (
                <tr key={d.domainId}>
                  <th scope="row">
                    {/* AWS numbers its domains (D1); the PMP ones only have an internal id. */}
                    {/^D\d/.test(d.domainId) && d.domainId !== d.name && `${d.domainId} · `}
                    {d.name}
                    {d.weightPercent !== null && <span className="muted"> (peso {d.weightPercent} %)</span>}
                  </th>
                  <td>{d.metrics.total}</td>
                  <td>{formatPercent(d.metrics.coverage)}</td>
                  <td>{formatPercent(d.metrics.performance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <PmpInsights cert={cert} questions={questions} stats={progress.stats} />
      <section aria-labelledby="recomendaciones">
        <h2 id="recomendaciones">Recomendaciones</h2>
        {weakest.length === 0 ? (
          <p>{NO_DATA}: aún no hay respuestas para recomendar dominios.</p>
        ) : (
          <ul>
            {weakest.map((d) => (
              <li key={d.domainId}>
                Repasa {d.name}: {formatPercent(d.metrics.performance)} de aciertos.
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="ultimas">
        <h2 id="ultimas">Últimas sesiones</h2>
        {history.length === 0 ? (
          <p>{NO_DATA}: todavía no hay sesiones finalizadas.</p>
        ) : (
          <ul>
            {history.map((h) => (
              <li key={h.id}>
                {formatDateTime(h.finishedAt)} · {h.mode === 'mock' ? 'Simulacro' : 'Práctica'} · {h.correct} de{' '}
                {h.total} ({formatPercent(h.percent)})
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

