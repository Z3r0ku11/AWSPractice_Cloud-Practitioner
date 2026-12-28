import { bankPhrase, capitalize } from '../lib/format'
import styles from './Brochures.module.css'
import CourseIcon, { type CourseIconName } from './CourseIcon'
import { finalName, lessonCount, paceText, studyText, type CourseOutline } from './outlines'

/** What comes with the course, with its own figures. Only what the site really gives: there are no videos. */
export default function CourseIncludes({ outline, bank }: { outline: CourseOutline; bank: number | null }) {
  const items: [CourseIconName, string][] = [
    ['classes', `${lessonCount(outline)} ${paceText(outline).toLowerCase()}`],
    ['time', studyText(outline)],
    ['files', `${outline.downloads} recursos descargables`],
    ['quizzes', capitalize(outline.quizzes)],
    ['mockExam', `${finalName(outline)} de ${outline.mockExam.questions} preguntas`],
    ...(bank === null ? [] : [['practice', capitalize(bankPhrase(bank))] as [CourseIconName, string]]),
    ['devices', 'Acceso en celular, tableta y computador'],
    ['forever', 'Clases y material para siempre'],
    ['certificate', 'Certificado del curso (no oficial)'],
  ]
  return (
    <section aria-labelledby="incluye">
      <h2 id="incluye">Este curso incluye</h2>
      <ul className={styles.includes}>
        {items.map(([icon, text]) => (
          <li key={icon}>
            <CourseIcon name={icon} />
            {text}
          </li>
        ))}
      </ul>
    </section>
  )
}
