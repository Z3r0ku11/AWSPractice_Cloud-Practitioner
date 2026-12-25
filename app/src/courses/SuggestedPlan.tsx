import { useState } from 'react'
import { BlockItems } from './Blocks'
import styles from './CourseIndex.module.css'
import { lessonTitle } from './courseItems'
import { Group } from './IndexParts'
import { minutesText } from './outlines'
import { minutesOf, sessionBlocks, tally, type BlockContext } from './planBlocks'
import type { StudyPlan } from './types'

/** The rhythm that the course suggests: weeks of study sessions, each one made of short blocks. */
export default function SuggestedPlan({ plan, context }: { plan: StudyPlan; context: BlockContext }) {
  const weeks = plan.calendar.map((w, i) => ({
    week: w.week,
    first: plan.calendar.slice(0, i).reduce((n, before) => n + before.sessions.length, 1),
    sessions: w.sessions.map((s) => ({ title: s.title, blocks: sessionBlocks(s) })),
  }))
  // Fixed on arrival: a week does not fold while its last box is being ticked.
  const [openWeek] = useState(() => weeks.find((w) => !w.sessions.every((s) => tally(s.blocks, context).finished))?.week)

  return (
    <div className={styles.index}>
      {weeks.map((w) => (
        <Group
          key={w.week}
          title={`Semana ${w.week}`}
          unit="sesiones"
          completed={w.sessions.filter((s) => tally(s.blocks, context).finished).length}
          total={w.sessions.length}
          minutes={minutesOf(w.sessions.flatMap((s) => s.blocks))}
          open={w.week === openWeek}
        >
          {w.sessions.map((s, i) => {
            const { completed, total } = tally(s.blocks, context)
            return (
              <li key={s.blocks[0].blockId} className={styles.session}>
                <h3>
                  Sesión {w.first + i}. {lessonTitle(s.title)}
                </h3>
                <p className={styles.meta}>
                  {completed} de {total} · {minutesText(minutesOf(s.blocks))}
                </p>
                <ul className={styles.items}>
                  <BlockItems blocks={s.blocks} context={context} />
                </ul>
              </li>
            )
          })}
        </Group>
      ))}
    </div>
  )
}
