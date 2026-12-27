import { Award, BookOpen, ChartColumn, ChevronDown, CircleHelp, LayoutDashboard, LogOut, Receipt, Target, UserRound, type LucideIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { SPACE_PAGES, type SpacePage } from '../components/navigation'
import { signOut } from './auth'
import styles from './SpaceMenu.module.css'

const ICONS: Record<string, LucideIcon> = {
  '': LayoutDashboard,
  cursos: BookOpen,
  pruebas: Target,
  calificaciones: ChartColumn,
  certificados: Award,
  compras: Receipt,
  cuenta: UserRound,
}

const initials = (name: string) => {
  const words = name.trim().split(/\s+/)
  return [words[0], words.length > 1 ? words[words.length - 1] : ''].map((w) => [...w][0] ?? '').join('').toLocaleUpperCase('es')
}

interface Props {
  user: { name: string; email: string } | null
  current: SpacePage
}

/** Menu of the private area. Large screens: a column that stays in view. Small ones: a button that says where you are and unfolds it. */
export default function SpaceMenu({ user, current }: Props) {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const close = () => setOpen(false)
  return (
    <div
      className={`ink ${styles.menu}`}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return
        close()
        toggle.current?.focus()
      }}
    >
      {user && (
        <div className={styles.user}>
          <span className={styles.avatar} aria-hidden="true">
            {initials(user.name)}
          </span>
          <div>
            <p className={styles.name}>{user.name}</p>
            <p className={styles.email}>{user.email}</p>
          </div>
        </div>
      )}
      <button ref={toggle} type="button" className={styles.toggle} aria-expanded={open} aria-controls="menu-espacio" onClick={() => setOpen(!open)}>
        <span>
          <span className={styles.where}>Menú: </span>
          {current.label}
        </span>
        <ChevronDown size={20} aria-hidden="true" />
      </button>
      <div id="menu-espacio" className={`${styles.body} ${open ? styles.open : ''}`}>
        <nav aria-label="Mi espacio">
          <ul>
            {SPACE_PAGES.map(({ section, to, label }) => {
              const Icon = ICONS[section]
              return (
                <li key={to}>
                  <Link to={to} aria-current={section === current.section ? 'page' : undefined} className={styles.item} onClick={close}>
                    <Icon size={20} aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
        <div className={styles.foot}>
          <Link to="/contacto" className={styles.item}>
            <CircleHelp size={20} aria-hidden="true" />
            Ayuda y contacto
          </Link>
          <button type="button" className={styles.item} onClick={signOut}>
            <LogOut size={20} aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  )
}
