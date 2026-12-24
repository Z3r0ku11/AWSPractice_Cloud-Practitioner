import { Moon, Sun } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useTheme } from '../state/theme'
import styles from './Layout.module.css'

const NAV: { to: string; label: string; end?: boolean }[] = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/cursos', label: 'Cursos' },
  { to: '/certificaciones', label: 'Certificaciones' },
  { to: '/practica', label: 'Práctica' },
  { to: '/simulacro', label: 'Simulacro' },
  { to: '/centro-estudio', label: 'Centro de estudio' },
  { to: '/flashcards', label: 'Flashcards' },
  { to: '/formulas-pmp', label: 'Fórmulas PMP' },
  { to: '/guia-examen', label: 'Guía del examen' },
  { to: '/progreso', label: 'Mi progreso' },
  { to: '/historial', label: 'Historial' },
  { to: '/configuracion', label: 'Configuración' },
]

export default function Layout() {
  const { resolved, setSetting } = useTheme()
  const toDark = resolved === 'light'
  return (
    <div className={styles.shell}>
      <a href="#contenido" className={styles.skip}>
        Saltar al contenido
      </a>
      <header className={styles.header}>
        <div className={styles.bar}>
          <span className={styles.brand}>Certification Practice Hub</span>
          <button
            type="button"
            className={styles.theme}
            onClick={() => setSetting(toDark ? 'dark' : 'light')}
            aria-label={toDark ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
          >
            {toDark ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
            <span>{toDark ? 'Modo oscuro' : 'Modo claro'}</span>
          </button>
        </div>
        <nav aria-label="Principal" className={styles.nav}>
          <ul>
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="contenido" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        <p>
          Certification Practice Hub es una plataforma independiente y no es material oficial de AWS ni de PMI ni de Scrum.org.
          Los porcentajes mostrados son porcentajes de aciertos, no puntuaciones oficiales.
        </p>
      </footer>
    </div>
  )
}
