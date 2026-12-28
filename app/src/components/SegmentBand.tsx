import type { CourseOutline } from '../courses/outlines'
import styles from './SegmentBand.module.css'

interface Props {
  /** What the band measures, e.g. "Peso de cada dominio en el examen". */
  label: string
  unit: string
  segments: readonly { name: string; value: number }[]
  accent: CourseOutline['accent']
}

/** One bar split in proportion: how an exam is divided by domain, or a course by module. */
export default function SegmentBand({ label, unit, segments, accent }: Props) {
  const text = `${label}: ${segments.map((s) => `${s.name}, ${s.value} ${unit}`).join('; ')}`
  return (
    <div role="img" aria-label={text} className={`${styles.band} ${styles[accent]}`}>
      {segments.map((s) => (
        <span key={s.name} style={{ flexGrow: s.value }} title={`${s.name}: ${s.value} ${unit}`} />
      ))}
    </div>
  )
}
