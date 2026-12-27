import styles from './courses.module.css'
import type { TextPart } from './lessonSteps'
import Markdown from './Markdown'

/** Text of a class. An answer stays folded, so that the person can try first. */
export default function LessonText({ parts }: { parts: readonly TextPart[] }) {
  return parts.map((p, i) =>
    p.answer ? (
      <details key={i} className={styles.answer}>
        <summary>Ver la pauta</summary>
        <Markdown text={p.text} />
      </details>
    ) : (
      <Markdown key={i} text={p.text} />
    ),
  )
}
