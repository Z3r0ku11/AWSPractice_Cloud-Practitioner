import { Fragment } from 'react'
import { lessonNumbers, lessonTitle } from './courseItems'
import styles from './CourseIndex.module.css'
import { Item } from './IndexParts'
import { blockDone, linkOf, recorded, type BlockContext } from './planBlocks'
import type { CampusCourseResponse, PlanBlock } from './types'

const resourcesOf = ({ kind, lessonId, resourceId }: PlanBlock, { resources }: CampusCourseResponse) =>
  resources.filter(
    (r) => r.resourceId === resourceId || ((kind === 'lesson' || kind === 'workshop') && r.lessonIds?.includes(lessonId ?? '')),
  )

const itemKind = ({ kind, content }: PlanBlock) => (kind === 'lesson' ? 'reading' : kind === 'exercise' && content ? 'case' : kind)

/** The blocks of a session or of a day, as rows of the course list. */
export function BlockItems({ blocks, context }: { blocks: readonly PlanBlock[]; context: BlockContext }) {
  const { courseId, data } = context
  const numbers = lessonNumbers(data.course.modules)
  return blocks.map((b, i) => (
    <Fragment key={b.blockId}>
      <Item
        to={linkOf(b, courseId, context.certificationId)}
        number={numbers.get(b.kind === 'lesson' ? (b.lessonId ?? '') : '')}
        title={lessonTitle(b.title)}
        kind={itemKind(b)}
        meta={`${b.minutes} min`}
        done={blockDone(b, context)}
        onTick={recorded(b, context) === null ? (done) => context.onTick(b.blockId, done) : undefined}
        courseId={courseId}
        resources={resourcesOf(b, data)}
      />
      {b.breakAfter && i < blocks.length - 1 ? <li className={styles.rest}>Pausa sugerida: {b.breakAfter} min</li> : null}
    </Fragment>
  ))
}
