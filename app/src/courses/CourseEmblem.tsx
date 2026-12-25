import { useState } from 'react'
import { isLocalCopy } from './config'
import styles from './courses.module.css'

type Bubble = [x: number, y: number, radius: number]
interface Emblem {
  lines?: string
  open: Bubble[]
  filled: Bubble
}

/**
 * Own emblem of each course, drawn with the answer bubbles of the site. They are not the badges of PMI or Scrum.org,
 * which only allow theirs to licensed or certified users, and they carry no exam name: that goes next to them as text.
 */
const DRAWINGS: Record<string, Emblem> = {
  // A project network: two parallel paths that reach the goal.
  'pmp-201': {
    lines: 'M18.4 28.4 26.6 20.6M18.4 35.6 26.6 43.4M37.4 20.6 45 27.8M37.4 43.4 45 36.2',
    open: [
      [14, 32, 5.5],
      [32, 16, 5.5],
      [32, 48, 5.5],
    ],
    filled: [50, 32, 7.5],
  },
  // Steps going up from the first one.
  'capm-101': {
    open: [
      [32, 48, 5.5],
      [32, 32, 5.5],
      [48, 48, 5.5],
      [48, 32, 5.5],
      [48, 16, 5.5],
    ],
    filled: [16, 48, 7],
  },
  // A cycle that grows on every turn.
  'sm-101': {
    open: [
      [44, 20, 2.5],
      [49, 32, 3],
      [44.4, 44.4, 3.5],
      [32, 49, 4],
      [19.6, 44.4, 4.5],
      [15, 32, 5],
    ],
    filled: [23, 17.5, 7.5],
  },
}

export default function CourseEmblem({ courseId }: { courseId: string }) {
  const [logo, setLogo] = useState<'waiting' | 'shown' | 'none'>(isLocalCopy(window.location.hostname) ? 'waiting' : 'none')
  const drawing = Object.hasOwn(DRAWINGS, courseId) ? DRAWINGS[courseId] : undefined
  if (!drawing) return null
  return (
    <>
      {logo !== 'none' && (
        <img
          className={styles.emblem}
          src={`/logos-locales/${courseId}.png`}
          alt=""
          hidden={logo === 'waiting'}
          onLoad={() => setLogo('shown')}
          onError={() => setLogo('none')}
        />
      )}
      {logo !== 'shown' && <Drawing {...drawing} />}
    </>
  )
}

function Drawing({ lines, open, filled: [cx, cy, r] }: Emblem) {
  return (
    <svg className={styles.emblem} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="1" y="1" width="62" height="62" rx="13" fill="#062a32" stroke="#4d7680" strokeWidth="1.5" />
      <g fill="none" stroke="#edf4f5" strokeWidth="2.5" strokeLinecap="round">
        {lines && <path d={lines} />}
        {open.map(([x, y, radius]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={radius} />
        ))}
      </g>
      <circle cx={cx} cy={cy} r={r} fill="#ffcf3f" />
    </svg>
  )
}
