import { useState } from 'react'
import { assessmentMeta, passedIds, quizzesAfterPlan } from './courseItems'
import CourseIndex from './CourseIndex'
import index from './CourseIndex.module.css'
import { Item } from './IndexParts'
import { outlineOf, rhythmText } from './outlines'
import PersonalPlan from './PersonalPlan'
import { saveTick } from './planApi'
import type { BlockContext } from './planBlocks'
import SuggestedPlan from './SuggestedPlan'
import type { CampusCourseResponse, GradesResponse } from './types'
import { useApi } from './useApi'

interface Props {
  courseId: string
  data: CampusCourseResponse
  /** The class to continue with. */
  openAt?: string
}

/** Contents of the course: the plan by days or weeks, when the API has one, and the list by module. */
export default function CourseContents({ courseId, data, openAt }: Props) {
  const outline = outlineOf(courseId)
  const rhythm = outline && rhythmText(outline)
  const { studyPlan } = data.course
  const canPlan = data.personalPlan !== undefined
  const hasPlan = canPlan || !!studyPlan
  const [byPlan, setByPlan] = useState(true)
  const [personal, setPersonal] = useState(data.personalPlan ?? null)
  const [ticks, setTicks] = useState<ReadonlySet<string> | null>(data.tickedBlockIds ? new Set(data.tickedBlockIds) : null)
  const [error, setError] = useState<string | null>(null)
  const grades = useApi<GradesResponse>(hasPlan ? '/api/me/grades' : null)

  const mark = (id: string, done: boolean) =>
    setTicks((now) => {
      const next = new Set(now)
      if (done) next.add(id)
      else next.delete(id)
      return next
    })
  const onTick = async (id: string, done: boolean) => {
    mark(id, done)
    setError(null)
    try {
      await saveTick(courseId, id, done)
    } catch {
      mark(id, !done)
      setError('No se pudo guardar la marca. Inténtalo de nuevo.')
    }
  }
  const quizzes = quizzesAfterPlan(data)
  const passed = passedIds(grades.status === 'ready' ? grades.data : null, courseId)
  const context: BlockContext = {
    courseId,
    data,
    grades: grades.status === 'ready' ? grades.data : null,
    certificationId: outline?.certificationId,
    ticks,
    onTick,
  }

  return (
    <section aria-labelledby="contenido" className="stack">
      <div>
        <h2 id="contenido">Contenido del curso</h2>
        <p className="muted">
          La casilla se marca sola cuando terminas una clase o apruebas un cuestionario.
          {hasPlan && byPlan && ticks && ' Los ejercicios, la práctica y el repaso los marcas tú, y no cuentan para el certificado.'}
        </p>
      </div>
      {hasPlan && (
        <div className="row" role="group" aria-label="Ordenar el contenido">
          <button type="button" className="btn" aria-pressed={byPlan} onClick={() => setByPlan(true)}>
            {canPlan ? 'Mi plan' : 'Por semana'}
          </button>
          <button type="button" className="btn" aria-pressed={!byPlan} onClick={() => setByPlan(false)}>
            Por módulo
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="notice notice-bad">
          {error}
        </p>
      )}
      {!(hasPlan && byPlan) ? (
        <CourseIndex courseId={courseId} data={data} openAt={openAt} />
      ) : grades.status === 'loading' ? (
        <p role="status">Cargando tu plan…</p>
      ) : (
        <>
          {canPlan && <PersonalPlan plan={personal} context={context} onSaved={setPersonal} />}
          {!personal && studyPlan && (
            <>
              <p>
                <strong>Plan sugerido{rhythm && `: ${rhythm}`}.</strong>
              </p>
              <SuggestedPlan plan={studyPlan} context={context} />
            </>
          )}
          {quizzes.length > 0 && (
            <section aria-labelledby="cuestionarios" className="stack">
              <div>
                <h3 id="cuestionarios">Cuestionarios del curso</h3>
                <p className="muted">Al terminar las clases, comprueba lo aprendido antes de la evaluación final.</p>
              </div>
              <div className={index.index}>
                <ul className={index.items}>
                  {quizzes.map((a) => (
                    <Item
                      key={a.assessmentId}
                      to={`/campus/${courseId}/evaluacion/${a.assessmentId}`}
                      title={a.title}
                      kind="quiz"
                      meta={assessmentMeta(a)}
                      done={passed.has(a.assessmentId)}
                    />
                  ))}
                </ul>
              </div>
            </section>
          )}
        </>
      )}
    </section>
  )
}
