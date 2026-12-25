import { useState } from 'react'
import { Link } from 'react-router-dom'
import BankInPreparation from '../components/BankInPreparation'
import CertPicker from '../components/CertPicker'
import { createRng, shuffle } from '../engines/quiz'
import { useCertParam } from '../hooks/useCertParam'
import LanguageSelector from '../components/LanguageSelector'
import { useLocalizedBank, type LocaleState } from '../hooks/useLocalizedBank'
import { isInsufficient, type ResolvedCert } from '../lib/activeBank'
import type { LoadedBank } from '../services/bankService'
import { loadFavorites, loadFlashcards, saveFavorites, saveFlashcards } from '../services/storage'
import type { FlashcardEntry, FlashcardsState } from '../types/progress'
import type { Question } from '../types/question'
import styles from './Flashcards.module.css'

type StatusFilter = 'todas' | 'pendientes' | 'aprendidas' | 'dificiles' | 'favoritas'

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'pendientes', label: 'Pendientes' },
  { value: 'aprendidas', label: 'Aprendidas' },
  { value: 'dificiles', label: 'Difíciles' },
  { value: 'favoritas', label: 'Favoritas' },
]

export default function Flashcards() {
  const { status, message, retry, cert, list, setCert } = useCertParam()
  return (
    <div className="stack narrow">
      <h1>Flashcards</h1>
      {status === 'loading' && <p role="status">Cargando catálogo…</p>}
      {status === 'error' && (
        <p role="alert" className="notice notice-bad">
          No se pudieron cargar los conteos del catálogo: {message}{' '}
          <button type="button" className="btn" onClick={retry}>
            Reintentar
          </button>
        </p>
      )}
      {status === 'ready' && !cert && <BankInPreparation action="Comenzar flashcards" />}
      {cert && (
        <>
          <CertPicker list={list} value={cert.id} onChange={setCert} />
          <FlashcardsLoader key={cert.id} cert={cert} />
        </>
      )}
    </div>
  )
}

function FlashcardsLoader({ cert }: { cert: ResolvedCert }) {
  const bank = useLocalizedBank(cert.bankId, cert.bankVersion, cert.id)
  if (bank.status === 'loading') return <p role="status">Cargando tarjetas…</p>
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
  if (isInsufficient(bank.data.questions.length)) return <BankInPreparation action="Comenzar flashcards" code={cert.code} />
  return (
    <>
      <LanguageSelector locale={bank.locale} />
      <Deck cert={cert} bank={bank.data} locale={bank.locale} />
    </>
  )
}

const entryOf = (state: FlashcardsState, id: string): FlashcardEntry =>
  state.cards[id] ?? { status: 'pending', hard: false, updatedAt: new Date(0).toISOString() }

function Deck({ cert, bank, locale }: { cert: ResolvedCert; bank: LoadedBank; locale: LocaleState }) {
  const [state, setState] = useState<FlashcardsState>(() => loadFlashcards(cert.id, undefined, cert.scope))
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites(cert.id, undefined, cert.scope))
  const [domainId, setDomainId] = useState('')
  const [taskId, setTaskId] = useState('')
  const [status, setStatus] = useState<StatusFilter>('todas')
  const [seed, setSeed] = useState<number | null>(null)
  const [position, setPosition] = useState(0)
  const [revealed, setRevealed] = useState(false)

  const taskIds = [...new Set(bank.questions.flatMap((q) => (q.taskId ? [q.taskId] : [])))].sort()
  const ecoTitle = (id: string) => cert.ecoTasks?.find((t) => t.id === id)?.title
  const favSet = new Set(favorites)

  const matches = (q: Question): boolean => {
    if (domainId && q.domainId !== domainId) return false
    if (taskId && q.taskId !== taskId) return false
    const e = entryOf(state, q.questionId)
    switch (status) {
      case 'pendientes':
        return e.status === 'pending'
      case 'aprendidas':
        return e.status === 'learned'
      case 'dificiles':
        return e.hard
      case 'favoritas':
        return favSet.has(q.questionId)
      default:
        return true
    }
  }
  const filtered = bank.questions.filter(matches)
  const deck = seed === null ? filtered : shuffle(filtered, createRng(seed))
  const index = Math.min(position, Math.max(0, deck.length - 1))
  const card = deck[index] as Question | undefined

  const go = (to: number) => {
    setPosition(Math.min(Math.max(0, to), Math.max(0, deck.length - 1)))
    setRevealed(false)
  }
  const refilter = () => {
    setPosition(0)
    setRevealed(false)
  }

  const update = (id: string, patch: Partial<FlashcardEntry>) => {
    const next: FlashcardsState = {
      ...state,
      cards: { ...state.cards, [id]: { ...entryOf(state, id), ...patch, updatedAt: new Date().toISOString() } },
    }
    setState(next)
    saveFlashcards(next, undefined, cert.scope)
  }
  const toggleFavorite = (id: string) => {
    const next = favSet.has(id) ? favorites.filter((f) => f !== id) : [...favorites, id]
    setFavorites(next)
    saveFavorites(cert.id, next, undefined, cert.scope)
  }

  const learned = bank.questions.filter((q) => entryOf(state, q.questionId).status === 'learned').length
  const hard = bank.questions.filter((q) => entryOf(state, q.questionId).hard).length

  if (bank.questions.length === 0) {
    return <p className="notice">El banco de {cert.code} está vacío: no hay tarjetas.</p>
  }

  return (
    <div className="stack">
      <section className="card stack" aria-label="Filtros">
        <div className={styles.filters}>
          <div className="field">
            <label htmlFor="fc-domain">Dominio</label>
            <select
              id="fc-domain"
              value={domainId}
              onChange={(e) => {
                setDomainId(e.target.value)
                refilter()
              }}
            >
              <option value="">Todos</option>
              {cert.domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id === d.name ? locale.domainName(cert, d.id) : `${d.id} · ${locale.domainName(cert, d.id)}`}
                </option>
              ))}
            </select>
          </div>
          {taskIds.length > 0 && (
            <div className="field">
              <label htmlFor="fc-task">Competencia</label>
              <select
                id="fc-task"
                value={taskId}
                onChange={(e) => {
                  setTaskId(e.target.value)
                  refilter()
                }}
              >
                <option value="">Todas</option>
                {taskIds
                  .filter((t) => !domainId || bank.questions.some((q) => q.taskId === t && q.domainId === domainId))
                  .map((t) => (
                    <option key={t} value={t}>
                      {ecoTitle(t) ? `${t} · ${ecoTitle(t)}` : t}
                    </option>
                  ))}
              </select>
            </div>
          )}
          <div className="field">
            <label htmlFor="fc-status">Estado</label>
            <select
              id="fc-status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as StatusFilter)
                refilter()
              }}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="muted">
          Aprendidas: {learned} de {bank.questions.length}. Difíciles: {hard}. Favoritas: {favorites.length}.
        </p>
      </section>

      {!card ? (
        <p className="notice">No hay tarjetas con este filtro. Cambia el dominio, la competencia o el estado.</p>
      ) : (
        <CardView
          key={card.questionId}
          cert={cert}
          card={locale.view(card)}
          locale={locale}
          position={index}
          total={deck.length}
          entry={entryOf(state, card.questionId)}
          favorite={favSet.has(card.questionId)}
          revealed={revealed}
          onReveal={() => setRevealed(true)}
          onPrev={() => go(index - 1)}
          onNext={() => go(index + 1)}
          onShuffle={() => {
            setSeed(Math.floor(Math.random() * 2 ** 31))
            refilter()
          }}
          onLearned={(v) => update(card.questionId, { status: v ? 'learned' : 'pending' })}
          onHard={(v) => update(card.questionId, { hard: v })}
          onFavorite={() => toggleFavorite(card.questionId)}
        />
      )}
      <p>
        <Link to={`/practica?cert=${cert.id}`}>Ir a Práctica</Link>
      </p>
    </div>
  )
}

interface CardProps {
  locale: LocaleState
  cert: ResolvedCert
  card: Question
  position: number
  total: number
  entry: FlashcardEntry
  favorite: boolean
  revealed: boolean
  onReveal: () => void
  onPrev: () => void
  onNext: () => void
  onShuffle: () => void
  onLearned: (v: boolean) => void
  onHard: (v: boolean) => void
  onFavorite: () => void
}

function CardView(p: CardProps) {
  const { card, entry } = p
  const correct = card.correctAnswers
    .map((id) => card.options.find((o) => o.id === id)?.text)
    .filter((t): t is string => t !== undefined)
  return (
    <section className="card stack" aria-label="Tarjeta">
      <div className={styles.meta}>
        <p>
          <strong>
            Tarjeta {p.position + 1} de {p.total}
          </strong>
        </p>
        <p className="row">
          <span className="badge">{p.locale.domainName(p.cert, card.domainId)}</span>
          <span className={entry.status === 'learned' ? 'badge badge-ok' : 'badge badge-warn'}>
            {entry.status === 'learned' ? 'Aprendida' : 'Pendiente'}
          </span>
          {entry.hard && <span className="badge badge-warn">Difícil</span>}
        </p>
      </div>
      <p className={styles.front}>{card.question}</p>
      {card.questionType === 'multiple' && <p className="muted">Esta pregunta tiene varias respuestas correctas.</p>}
      <ol className={styles.options} type="A">
        {card.options.map((o) => (
          <li key={o.id}>{o.text}</li>
        ))}
      </ol>
      {p.revealed ? (
        <div role="status" className="notice notice-ok stack">
          <p>
            <strong>Respuesta correcta:</strong> {correct.join(' | ')}
          </p>
          <p className="explanation">{card.explanation ?? 'Sin explicación disponible.'}</p>
        </div>
      ) : (
        <div>
          <button type="button" className="btn btn-primary" onClick={p.onReveal}>
            Mostrar respuesta
          </button>
        </div>
      )}
      <div className="row">
        <button type="button" className="btn" disabled={p.position === 0} onClick={p.onPrev}>
          Anterior
        </button>
        <button type="button" className="btn" disabled={p.position >= p.total - 1} onClick={p.onNext}>
          Siguiente
        </button>
        <button type="button" className="btn" onClick={p.onShuffle}>
          Barajar
        </button>
      </div>
      <div className="row">
        <button type="button" className="btn" aria-pressed={entry.status === 'learned'} onClick={() => p.onLearned(entry.status !== 'learned')}>
          {entry.status === 'learned' ? 'Volver a pendiente' : 'Marcar como aprendida'}
        </button>
        <button type="button" className="btn" aria-pressed={entry.hard} onClick={() => p.onHard(!entry.hard)}>
          {entry.hard ? 'Quitar de difíciles' : 'Marcar como difícil'}
        </button>
        <button type="button" className="btn" aria-pressed={p.favorite} onClick={p.onFavorite}>
          {p.favorite ? 'Quitar de favoritas' : 'Añadir a favoritas'}
        </button>
      </div>
    </section>
  )
}
