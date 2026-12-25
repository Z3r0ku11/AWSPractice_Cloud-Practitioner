import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import styles from './PagePanel.module.css'

interface Props {
  title: string
  back?: { to: string; label: string }
  children: ReactNode
}

/** Opening panel of the pages about one certification or one course. */
export default function PagePanel({ title, back, children }: Props) {
  return (
    <section className={`ink ${styles.panel}`}>
      {back && (
        <p>
          <Link to={back.to}>{back.label}</Link>
        </p>
      )}
      <h1>{title}</h1>
      {children}
    </section>
  )
}
