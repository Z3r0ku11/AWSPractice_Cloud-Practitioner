import styles from './CourseIcon.module.css'

const PATHS = {
  classes: 'M5 2.5h7l4 4v11H5ZM12 2.5v4h4M8 10h5M8 13.5h5',
  time: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM10 6v4l3 2',
  files: 'M10 3v9M6.5 8.5 10 12l3.5-3.5M3.5 13v4h13v-4',
  quizzes: 'm3 5 1.5 1.5L7 4M3 14l1.5 1.5L7 13M10 5.5h7M10 14.5h7',
  mockExam: 'M10 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM10 7.5V11l2.5 1.5M8 2h4',
  practice: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  devices: 'M6 2.5h8v15H6ZM9 15h2',
  forever: 'M10 10c-1.5-2-2.5-3-4-3a3 3 0 0 0 0 6c1.5 0 2.5-1 4-3s2.5-3 4-3a3 3 0 0 1 0 6c-1.5 0-2.5-1-4-3Z',
  certificate: 'M10 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM7.5 11l-1 6.5 3.5-2 3.5 2-1-6.5',
  case: 'M3 6.5h14V16H3ZM7 6.5V4h6v2.5M3 11h14',
  calendar: 'M3.5 4.5h13v12h-13ZM3.5 8.5h13M7 2.5v3.5M13 2.5v3.5M7 12h2M11 12h2',
}

export type CourseIconName = keyof typeof PATHS

/** Icons of what a course brings, always next to their text. */
export default function CourseIcon({ name }: { name: CourseIconName }) {
  return (
    <svg className={styles.icon} viewBox="0 0 20 20" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
