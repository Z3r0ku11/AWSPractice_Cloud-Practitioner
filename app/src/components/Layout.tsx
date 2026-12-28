import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAccess } from '../courses/access'
import { signOut } from '../courses/auth'
import { coursesConfig } from '../courses/config'
import { outlines } from '../courses/outlines'
import { useToken } from '../courses/session'
import { certifications } from '../certifications'
import { useTheme } from '../state/theme'
import { BrandMark } from './Brand'
import styles from './Layout.module.css'
import { CONDITIONS, memberGroups, NAV_LINKS, pageTitle, SPACE, type NavGroup, type NavItem } from './navigation'

const linkClass = ({ isActive }: { isActive: boolean }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)

function Item({ item, onFollow }: { item: NavItem; onFollow: () => void }) {
  return (
    <li>
      <NavLink to={item.to} className={linkClass} onClick={onFollow}>
        {item.label}
      </NavLink>
    </li>
  )
}

/** Desktop: a button that opens a list. Small screens: a heading with its list always open (see the CSS). */
function Group({ group, onFollow }: { group: NavGroup; onFollow: () => void }) {
  const { label, items } = group
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLLIElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()
  const current = items.some((i) => pathname === i.to)
  const id = `menu-${group.id}`

  useEffect(() => {
    if (!open) return
    const closeOutside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
    }
  }, [open])

  return (
    <li
      ref={root}
      className={styles.group}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return
        setOpen(false)
        button.current?.focus()
      }}
    >
      <button
        ref={button}
        type="button"
        className={`${styles.link} ${styles.groupButton} ${current ? styles.active : ''}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {label}
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      <p className={styles.groupLabel}>{label}</p>
      <ul id={id} className={`${styles.panel} ${open ? styles.panelOpen : ''}`}>
        {items.map((item) => (
          <Item
            key={item.to}
            item={item}
            onFollow={() => {
              setOpen(false)
              onFollow()
            }}
          />
        ))}
      </ul>
    </li>
  )
}

function Header() {
  const { resolved, setSetting } = useTheme()
  const token = useToken()
  const access = useAccess()
  const [menuOpen, setMenuOpen] = useState(false)
  const toDark = resolved === 'light'
  const close = () => setMenuOpen(false)
  return (
    <header className={`ink ${styles.header}`}>
      <div className={styles.bar}>
        <Link to="/" className={styles.brand} onClick={close}>
          <BrandMark />
          Certification Practice Hub
          <span className="visually-hidden">, inicio</span>
        </Link>
        <nav id="menu-principal" aria-label="Principal" className={`${styles.nav} ${menuOpen ? styles.navOpen : ''}`}>
          <ul>
            {NAV_LINKS.map((item) => (
              <Item key={item.to} item={item} onFollow={close} />
            ))}
            {memberGroups(access).map((g) => (
              <Group key={g.id} group={g} onFollow={close} />
            ))}
          </ul>
        </nav>
        <div className={styles.actions}>
          {coursesConfig.apiUrl && (
            <Link className={`btn ${styles.account}`} to={token ? SPACE : `/ingresar?volver=${encodeURIComponent(SPACE)}`} onClick={close}>
              {token ? 'Mi espacio' : 'Ingresar'}
            </Link>
          )}
          <button
            type="button"
            className={`${styles.icon} ${styles.theme}`}
            onClick={() => setSetting(toDark ? 'dark' : 'light')}
            aria-label={toDark ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
          >
            {toDark ? <Moon size={20} aria-hidden="true" /> : <Sun size={20} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className={`${styles.icon} ${styles.menuButton}`}
            aria-expanded={menuOpen}
            aria-controls="menu-principal"
            aria-label="Menú"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  const access = useAccess()
  const token = useToken()
  const groups: NavGroup[] = [
    { id: 'conocer', label: 'Conocer', items: [...NAV_LINKS, CONDITIONS] },
    { id: 'cursos', label: 'Cursos', items: outlines.map((o) => ({ to: `/cursos/${o.courseId}`, label: o.exam })) },
    {
      id: 'pruebas',
      label: 'Pruebas de práctica',
      items: certifications.map((c) => ({ to: `/certificaciones/${c.id}`, label: c.code })),
    },
    ...memberGroups(access),
  ]
  return (
    <footer className={`ink ${styles.footer}`}>
      <div className={styles.footerInner}>
        <nav aria-label="Pie de página" className={styles.footerNav}>
          {groups.map((g) => (
            <div key={g.id}>
              <h2>{g.label}</h2>
              <ul>
                {g.items.map((i) => (
                  <li key={i.to}>
                    <Link to={i.to}>{i.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        {token && (
          <p className={styles.signOut}>
            <button type="button" className="btn" onClick={signOut}>
              Cerrar sesión
            </button>
          </p>
        )}
        <p>
          Certification Practice Hub es una plataforma independiente y no es material oficial de AWS ni de PMI ni de Scrum.org.
          Los porcentajes mostrados son porcentajes de aciertos, no puntuaciones oficiales.
        </p>
      </div>
    </footer>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = pageTitle(pathname)
    window.scrollTo(0, 0)
  }, [pathname])
  // The home page draws its own full-width bands.
  const home = pathname === '/'
  return (
    <div className={styles.shell}>
      <a
        href="#contenido"
        className={styles.skip}
        onClick={(e) => {
          // The address after # belongs to the router: following the link would leave the page.
          e.preventDefault()
          document.getElementById('contenido')?.focus()
        }}
      >
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" tabIndex={-1} className={home ? styles.home : styles.main}>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
