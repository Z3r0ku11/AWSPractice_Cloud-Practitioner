import { useState } from 'react'
import { isLocalCopy } from '../courses/config'
import styles from './Emblem.module.css'

type Bubble = [x: number, y: number, radius: number]
interface Shape {
  lines?: string
  open: Bubble[]
  filled: Bubble
}

/**
 * Own emblem of each certification and course, drawn with the answer bubbles of the site. They are not the badges of
 * AWS, PMI or Scrum.org, which only allow theirs to licensed or certified users, and they carry no exam name: that goes next to them as text.
 */
const DRAWINGS: Record<string, Shape> = {
  // A cloud.
  'clf-c02': {
    open: [
      [16, 42, 5.5],
      [32, 42, 5.5],
      [48, 42, 5.5],
      [24, 28, 5.5],
    ],
    filled: [40, 25.5, 7.5],
  },
  // Several inputs, one answer.
  'aif-c01': {
    lines: 'M20.9 19.3 42.6 28.7M21.5 32H42M20.9 44.7 42.6 35.3',
    open: [
      [15.5, 17, 5.5],
      [15.5, 32, 5.5],
      [15.5, 47, 5.5],
    ],
    filled: [49.5, 32, 7.5],
  },
  // One entrance that spreads the load over two tiers.
  'saa-c03': {
    lines: 'M26.6 20.4 21.6 27.4M37.4 20.4 42.4 27.4M18 37.5V44.5M46 37.5V44.5',
    open: [
      [18, 32, 5.5],
      [46, 32, 5.5],
      [18, 50, 5.5],
      [46, 50, 5.5],
    ],
    filled: [32, 14.5, 7.5],
  },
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
  // A question to an assistant.
  'ia-n1': {
    lines: 'M18 13H46A7 7 0 0 1 53 20V37A7 7 0 0 1 46 44H31L21 52.5V44H18A7 7 0 0 1 11 37V20A7 7 0 0 1 18 13Z',
    open: [
      [20, 28.5, 3],
      [30, 28.5, 3],
    ],
    filled: [42, 28.5, 5.5],
  },
  // One wheel that moves the rest of the work.
  'ia-n2': {
    lines: 'M32 24.5V19M32 39.5V45M25.5 28.3 20.8 25.5M38.5 35.7 43.2 38.5M38.5 28.3 43.2 25.5M25.5 35.7 20.8 38.5',
    open: [
      [32, 14.5, 4.5],
      [32, 49.5, 4.5],
      [16.8, 23.2, 4.5],
      [47.2, 23.2, 4.5],
      [16.8, 40.8, 4.5],
      [47.2, 40.8, 4.5],
    ],
    filled: [32, 32, 7.5],
  },
  // Code around the pieces of a system.
  'ia-n3': {
    lines: 'M20 18 9.5 32 20 46M44 18 54.5 32 44 46M32 20.5V24.5M32 39.5V43.5',
    open: [
      [32, 15, 5.5],
      [32, 49, 5.5],
    ],
    filled: [32, 32, 7.5],
  },
}

/** A certification and its course share the emblem. */
const SAME_AS: Record<string, string> = {
  'pmp-2026': 'pmp-201',
  'clf-101': 'clf-c02',
  'aif-101': 'aif-c01',
  'saa-101': 'saa-c03',
}

export default function Emblem({ id }: { id: string }) {
  const name = SAME_AS[id] ?? id
  const [logo, setLogo] = useState<'waiting' | 'shown' | 'none'>(isLocalCopy(window.location.hostname) ? 'waiting' : 'none')
  const drawing = Object.hasOwn(DRAWINGS, name) ? DRAWINGS[name] : undefined
  if (!drawing) return null
  return (
    <>
      {logo !== 'none' && (
        <img
          className={styles.emblem}
          src={`/logos-locales/${name}.png`}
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

function Drawing({ lines, open, filled: [cx, cy, r] }: Shape) {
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
