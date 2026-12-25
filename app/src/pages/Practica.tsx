import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import BankInPreparation from '../components/BankInPreparation'
import { useResolvedCerts } from '../hooks/useResolvedCerts'
import { isInsufficient, type ResolvedCert } from '../lib/activeBank'
import { availableCount, createSession, selectQuestions } from '../engines/quiz'
import LanguageSelector from '../components/LanguageSelector'
import { useLocalizedBank, type LocaleState } from '../hooks/useLocalizedBank'
import type { LoadedBank } from '../services/bankService'
import { loadFavorites, loadProgress, loadSession, saveSession } from '../services/storage'
import type { QuizMode, SelectionMode } from '../types/progress'

const SELECTIONS: { value: SelectionMode; label: string }[] = [
  { value: 'all', label: 'Todas las preguntas' },
  { value: 'domain', label: 'Por dominio' },
  { value: 'competency', label: 'Por competencia' },
  { value: 'never-answered', label: 'Nunca respondidas' },
  { value: 'incorrect', label: 'Incorrectas' },
  { value: 'favorites', label: 'Favoritas' },
  { value: 'smart-review', label: 'Repaso inteligente' },
]

const DEFAULT_COUNT = 10

export default function Practica() {
  const [params, setParams] = useSearchParams()
  const resolved = useResolvedCerts()
  const available = resolved.certs.filter((c) => c.bankId !== null)
  const requested = params.get('cert')
  const cert = available.find((c) => c.id === requested) ?? available[0]

  if (resolved.status === 'loading') {
    return (
      <div className="stack narrow">
        <h1>Práctica</h1>
        <p role="status">Cargando catálogo…</p>
      </div>
    )
  }
  if (resolved.status === 'error') {
    return (
      <div className="stack narrow">
        <h1>Práctica</h1>
        <p role="alert" className="notice notice-bad">
          No se pudieron cargar los conteos del catálogo: {resolved.message}{' '}
          <button type="button" className="btn" onClick={resolved.retry}>
            Reintentar
          </button>
        </p>
      </div>
    )
  }
  if (!cert) {
    return (
      <div className="stack narrow">
        <h1>Práctica</h1>
        <BankInPreparation action="Comenzar práctica" />
      </div>
    )
  }

  return (
    <div className="stack narrow">
      <h1>Práctica</h1>
      <div className="field">
        <label htmlFor="cert">Certificación</label>
        <select id="cert" value={cert.id} onChange={(e) => setParams({ cert: e.target.value })}>
          {available.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}: {c.name}
            </option>
          ))}
        </select>
      </div>
      <SetupLoader key={cert.id} cert={cert} initial={initialFromParams(params)} />
    </div>
  )
}

/** Prefill from a link such as the study center's "practicar este tema" (selection, domain, task). */
interface Initial {
  selection?: SelectionMode
  domainId?: string
  taskId?: string
}

function initialFromParams(params: URLSearchParams): Initial {
  const sel = params.get('selection')
  return {
    selection: SELECTIONS.find((s) => s.value === sel)?.value,
    domainId: params.get('domain') ?? undefined,
    taskId: params.get('task') ?? undefined,
  }
}

function SetupLoader({ cert, initial }: { cert: ResolvedCert; initial: Initial }) {
  const bank = useLocalizedBank(cert.bankId, cert.bankVersion, cert.id)
  if (bank.status === 'loading') return <p role="status">Cargando preguntas…</p>
  if (bank.status === 'error') {
    return (
      <p role="alert" className="notice notice-bad">
        No se pudo cargar el banco: {bank.message}
      </p>
    )
  }
  if (bank.status !== 'ready') return null
  if (isInsufficient(bank.data.questions.length)) return <BankInPreparation action="Comenzar práctica" code={cert.code} />
  return (
    <>
      <LanguageSelector locale={bank.locale} />
      <Setup cert={cert} bank={bank.data} initial={initial} locale={bank.locale} />
    </>
  )
}

function Setup({ cert, bank, initial, locale }: { cert: ResolvedCert; bank: LoadedBank; initial: Initial; locale: LocaleState }) {
  const certId = cert.id
  const scope = cert.scope
  const navigate = useNavigate()
  const [progress] = useState(() => loadProgress(certId, undefined, scope))
  const [favorites] = useState(() => loadFavorites(certId, undefined, scope))
  const [saved] = useState(() => loadSession(certId, undefined, scope))
  const [mode, setMode] = useState<QuizMode>('practice')
  const taskIds = [...new Set(bank.questions.flatMap((q) => (q.taskId ? [q.taskId] : [])))].sort()
  const initialSelection: SelectionMode =
    initial.selection === 'competency' && taskIds.length === 0 ? 'all' : (initial.selection ?? 'all')
  const [selection, setSelection] = useState<SelectionMode>(initialSelection)
  const [domainId, setDomainId] = useState(
    cert.domains.some((d) => d.id === initial.domainId) ? (initial.domainId as string) : (cert.domains[0]?.id ?? ''),
  )
  const [taskId, setTaskId] = useState(taskIds.includes(initial.taskId ?? '') ? (initial.taskId as string) : '')
  const [countText, setCountText] = useState(String(DEFAULT_COUNT))

  const selectionOptions = SELECTIONS.filter((s) => s.value !== 'competency' || taskIds.length > 0)
  const effectiveTask = taskId || taskIds[0] || ''
  const max = availableCount(bank.questions, {
    mode: selection,
    domainId,
    taskId: effectiveTask,
    stats: progress.stats,
    favorites,
  })
  const requestedCount = Number.parseInt(countText, 10)
  const count = Number.isFinite(requestedCount) ? Math.min(Math.max(requestedCount, 1), Math.max(max, 1)) : Math.min(DEFAULT_COUNT, max)

  const start = (e: FormEvent) => {
    e.preventDefault()
    if (max === 0) return
    const seed = Math.floor(Math.random() * 2 ** 31)
    const now = new Date()
    const questions = selectQuestions(bank.questions, {
      mode: selection,
      domainId,
      taskId: effectiveTask,
      count,
      seed,
      stats: progress.stats,
      favorites,
    })
    const timeLimitSec =
      mode === 'mock' && cert.exam && cert.exam.durationMinutes !== null && cert.exam.questionCount
        ? Math.round((questions.length * cert.exam.durationMinutes * 60) / cert.exam.questionCount)
        : null
    const session = createSession({
      id: `${now.getTime().toString(36)}-${seed.toString(36)}`,
      certId,
      mode,
      selection,
      questions,
      seed,
      now,
      timeLimitSec,
    })
    saveSession(session, undefined, scope)
    navigate(`/quiz/${certId}`)
  }

  return (
    <form onSubmit={start} noValidate className="card stack" aria-label="Configurar sesión">
      {saved && (
        <p className="notice">
          {saved.finishedAt ? (
            <>
              Tienes resultados de una sesión anterior. <Link to={`/quiz/${certId}`}>Ver resultados</Link>.
            </>
          ) : (
            <>
              Tienes una sesión en curso. <Link to={`/quiz/${certId}`}>Continuar sesión</Link>. Si empiezas una nueva,
              la sesión en curso se reemplaza.
            </>
          )}
        </p>
      )}

      <fieldset className="field">
        <legend>Modo de sesión</legend>
        <label>
          <input type="radio" name="mode" checked={mode === 'practice'} onChange={() => setMode('practice')} /> Práctica
          (respuesta inmediata)
        </label>
        <label>
          <input type="radio" name="mode" checked={mode === 'mock'} onChange={() => setMode('mock')} /> Simulacro
          (respuestas al finalizar)
        </label>
      </fieldset>

      <div className="field">
        <label htmlFor="selection">Selección de preguntas</label>
        <select id="selection" value={selection} onChange={(e) => setSelection(e.target.value as SelectionMode)}>
          {selectionOptions.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {selection === 'domain' && (
        <div className="field">
          <label htmlFor="domain">Dominio</label>
          <select id="domain" value={domainId} onChange={(e) => setDomainId(e.target.value)}>
            {cert.domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.id} · {locale.domainName(cert, d.id)}
              </option>
            ))}
          </select>
        </div>
      )}

      {selection === 'competency' && (
        <div className="field">
          <label htmlFor="task">Competencia</label>
          <select id="task" value={effectiveTask} onChange={(e) => setTaskId(e.target.value)}>
            {taskIds.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="field">
        <label htmlFor="count">Número de preguntas (máximo {max})</label>
        <input
          id="count"
          type="number"
          min={1}
          max={Math.max(max, 1)}
          value={countText}
          onChange={(e) => setCountText(e.target.value)}
          disabled={max === 0}
        />
      </div>

      {max === 0 && <p className="notice">No hay preguntas disponibles con esta selección.</p>}
      <div>
        <button type="submit" className="btn btn-primary" disabled={max === 0}>
          Comenzar ({max === 0 ? 0 : count} preguntas)
        </button>
      </div>
    </form>
  )
}

