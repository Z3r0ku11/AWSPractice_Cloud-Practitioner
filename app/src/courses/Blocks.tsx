import { lessonNumbers, lessonTitle } from './courseItems'
import { Item } from './IndexParts'
import { blockDone, linkOf, recorded, type BlockContext } from './planBlocks'
import type { PlanBlock } from './types'

/** The blocks of a session or of a day, as rows of the course list. */
export function BlockItems({ blocks, context }: { blocks: readonly PlanBlock[]; context: BlockContext }) {
  const { courseId, data } = context
  const numbers = lessonNumbers(data.course.modules)
  return blocks.map((b) => (
    <Item
      key={b.blockId}
      to={linkOf(b, context)}
      number={numbers.get(b.kind === 'lesson' ? (b.lessonId ?? '') : '')}
      title={lessonTitle(b.title)}
      kind={b.kind === 'lesson' ? 'reading' : b.kind}
      meta={`${b.minutes} min`}
      done={blockDone(b, context)}
      onTick={recorded(b, context) === null ? (done) => context.onTick(b.blockId, done) : undefined}
      courseId={courseId}
      resources={
        b.kind === 'lesson' || b.kind === 'workshop' ? data.resources.filter((r) => r.lessonIds?.includes(b.lessonId ?? '')) : []
      }
    />
  ))
}
