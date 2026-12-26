import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { createSession, selectQuestions } from '../engines/quiz'
import { useLocalizedBank } from '../hooks/useLocalizedBank'
import { useResolvedCerts } from '../hooks/useResolvedCerts'
import type { ResolvedCert } from '../lib/activeBank'
import { loadProgress, loadSession, saveSession } from '../services/storage'
import { useAccess } from './access'
import { lessonTitle } from './courseItems'
import CoursePractice from './CoursePractice'
import lesson from './LessonPage.module.css'
import { savePlace } from './lessonPlace'
import { outlineOf } from './outlines'
import { saveTick } from './planApi'
import { courseBlocks, nextBlock } from './planBlocks'
import PracticeEnded from './PracticeEnded'
import { ResourceList } from './Resources'
import StepReader from './StepReader'
import type { BlockContent, CampusCourseResponse, PlanBlock } from './types'
import { Pending, RequireSession } from './ui'
import { useApi } from './useApi'

export function CampusBloque() {
  const { courseId = '', blockId = '' } = useParams()
  return (
    <RequireSession title="Sesión de estudio">
      <BlockPage key={`${courseId}/${blockId}`} courseId={courseId} blockId={blockId} />
    </RequireSession>
  )
}

/** A block with a page of its own: a case read in steps, an exercise with its file, or practice with its assigned questions. */
function BlockPage({ courseId, blockId }: { courseId: string; blockId: string }) {
  const course = useApi<CampusCourseResponse>(`/api/campus/courses/${encodeURIComponent(courseId)}`)
  if (course.status !== 'ready') return <Pending state={course} courseId={courseId} label="Cargando la sesión…" />
  const block = courseBlocks(course.data).find((b) => b.blockId === blockId)
  const files = course.data.resources.filter((r) => r.resourceId === block?.resourceId)
  const certId = outlineOf(courseId)?.certificationId
  const end = block && <BlockEnd courseId={courseId} block={block} data={course.data} />

  return (
    <article className="stack narrow">
      <p className={lesson.top}>
        <Link to={`/campus/${courseId}`}>Volver al curso</Link>
        {block && <span className="muted">{block.minutes} min</span>}
      </p>
      <h1 className={lesson.title}>{block ? lessonTitle(block.title) : 'Este bloque ya no está en tu plan'}</h1>
      {files.length > 0 && <ResourceList courseId={courseId} resources={files} />}
      {block?.questionIds?.length ? (
        certId ? (
          <AssignedPractice courseId={courseId} blockId={blockId} questionIds={block.questionIds} certId={certId} />
        ) : (
          <OwnQuestions courseId={courseId} blockId={blockId} />
        )
      ) : null}
      {block?.content ? (
        <BlockText courseId={courseId} blockId={blockId}>
          {end}
        </BlockText>
      ) : (
        end
      )}
    </article>
  )
}

const useContent = (courseId: string, blockId: string) =>
  useApi<BlockContent>(`/api/campus/courses/${encodeURIComponent(courseId)}/blocks/${encodeURIComponent(blockId)}`)

/** The text of a block. Its end shows only on the last step. */
function BlockText({ courseId, blockId, children }: { courseId: string; blockId: string; children: ReactNode }) {
  const content = useContent(courseId, blockId)
  if (content.status !== 'ready') return <Pending state={content} courseId={courseId} label="Cargando el caso…" />
  return (
    <StepReader courseId={courseId} id={blockId} body={content.data.body ?? ''}>
      {(isLast) => isLast && children}
    </StepReader>
  )
}

/** The questions of a course without a bank in this site. */
function OwnQuestions({ courseId, blockId }: { courseId: string; blockId: string }) {
  const content = useContent(courseId, blockId)
  if (content.status !== 'ready') return <Pending state={content} courseId={courseId} label="Cargando preguntas…" />
  return <CoursePractice courseId={courseId} blockId={blockId} questions={content.data.questions ?? []} />
}

function BlockEnd({ courseId, block, data }: { courseId: string; block: PlanBlock; data: CampusCourseResponse }) {
  const [done, setDone] = useState(data.tickedBlockIds?.includes(block.blockId) ?? null)
  const [failed, setFailed] = useState(false)
  const next = nextBlock(data, courseId, `/campus/${courseId}/bloque/${block.blockId}`) ?? { to: `/campus/${courseId}`, title: 'tu curso' }

  const finish = async () => {
    setFailed(false)
    try {
      await saveTick(courseId, block.blockId, true)
      savePlace(courseId, block.blockId, 0, 0)
      setDone(true)
    } catch {
      setFailed(true)
    }
  }

  return (
    <div className={lesson.end}>
      {failed && (
        <p role="alert" className="notice notice-bad">
          No se pudo guardar. Inténtalo de nuevo.
        </p>
      )}
      {done && (
        <p role="status" className={lesson.completed}>
          Bloque hecho.
        </p>
      )}
      <div className="row">
        {done === false && (
          <button type="button" className="btn" onClick={finish}>
            Marcar como hecho
          </button>
        )}
        <Link className={done === false ? 'btn' : 'btn btn-primary'} to={next.to}>
          Sigue con: {next.title}
        </Link>
      </div>
    </div>
  )
}

interface PracticeProps {
  courseId: string
  blockId: string
  questionIds: readonly string[]
  certId: string
}

function AssignedPractice(props: PracticeProps) {
  const access = useAccess()
  const resolved = useResolvedCerts()
  if (access.status === 'ready' && !access.practice.includes(props.certId)) {
    return <PracticeEnded certId={props.certId} until={access.practiceUntil[props.certId]} />
  }
  if (resolved.status === 'loading' || access.status === 'loading') return <p role="status">Cargando preguntas…</p>
  const cert = resolved.certs.find((c) => c.id === props.certId && c.bankId !== null)
  if (!cert) {
    return (
      <p role="alert" className="notice notice-bad">
        No se pudo abrir el banco de preguntas de este curso.
      </p>
    )
  }
  return <PracticeStart courseId={props.courseId} blockId={props.blockId} questionIds={props.questionIds} cert={cert} />
}

function PracticeStart({ courseId, blockId, questionIds, cert }: Omit<PracticeProps, 'certId'> & { cert: ResolvedCert }) {
  const navigate = useNavigate()
  const bank = useLocalizedBank(cert.bankId, cert.bankVersion, cert.id)
  const returnTo = `/campus/${courseId}/bloque/${blockId}`
  const [saved] = useState(() => loadSession(cert.id, undefined, cert.scope))
  // The id of the session says which block it belongs to.
  const [last] = useState(() =>
    loadProgress(cert.id, undefined, cert.scope)
      .history.filter((h) => h.id.startsWith(`${blockId}~`))
      .reduce<{ correct: number; total: number; finishedAt: string } | null>((a, b) => (a && a.finishedAt > b.finishedAt ? a : b), null),
  )
  if (bank.status === 'error') {
    return (
      <p role="alert" className="notice notice-bad">
        No se pudo cargar el banco: {bank.message}
      </p>
    )
  }
  if (bank.status !== 'ready') return <p role="status">Cargando preguntas…</p>

  const available = bank.data.questions.filter((q) => questionIds.includes(q.questionId)).length
  if (available === 0) {
    return (
      <p role="alert" className="notice notice-bad">
        Las preguntas de esta sesión ya no están en el banco.
      </p>
    )
  }

  const open = saved && !saved.finishedAt ? saved : null
  const mine = open?.returnTo === returnTo
  const start = () => {
    const now = new Date()
    const s = Math.floor(Math.random() * 2 ** 31)
    const questions = selectQuestions(bank.data.questions, { mode: 'assigned', questionIds, count: questionIds.length, seed: s })
    const id = `${blockId}~${now.getTime().toString(36)}`
    saveSession(
      createSession({ id, certId: cert.id, mode: 'practice', selection: 'assigned', questions, seed: s, now, returnTo }),
      undefined,
      cert.scope,
    )
    navigate(`/quiz/${cert.id}`)
  }

  return (
    <section className="card stack" aria-label="Práctica">
      <p>
        {available} {available === 1 ? 'pregunta elegida' : 'preguntas elegidas'} para esta sesión. Ves la explicación después de cada
        respuesta.
      </p>
      {last && (
        <p>
          <strong>
            Tu último resultado: {last.correct} de {last.total} correctas.
          </strong>
        </p>
      )}
      {open && !mine && (
        <p className="notice notice-info">Tienes otra práctica en curso. Si empiezas esta, la reemplaza.</p>
      )}
      <div className="row">
        {mine && (
          <Link className="btn btn-primary" to={`/quiz/${cert.id}`}>
            Continuar la práctica
          </Link>
        )}
        <button type="button" className={mine || last ? 'btn' : 'btn btn-primary'} onClick={start}>
          {mine || last ? 'Empezar de nuevo' : 'Empezar la práctica'}
        </button>
      </div>
    </section>
  )
}
