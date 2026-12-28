import { lazy, Suspense, type ComponentType, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import CentroEstudio from './pages/CentroEstudio'
import Certificaciones from './pages/Certificaciones'
import Configuracion from './pages/Configuracion'
import Flashcards from './pages/Flashcards'
import FormulasPMP from './pages/FormulasPMP'
import Historial from './pages/Historial'
import Inicio from './pages/Inicio'
import NotFound from './pages/NotFound'
import Practica from './pages/Practica'
import Progreso from './pages/Progreso'
import Quiz from './pages/Quiz'
import Simulacro from './pages/Simulacro'
import AccessProvider from './courses/AccessProvider'
import type * as CoursePages from './courses/pages'
import RequirePractice from './courses/RequirePractice'
import { ThemeProvider } from './state/ThemeProvider'

// Recharts is large; the dashboard is loaded on demand.
const Dashboard = lazy(() => import('./pages/Dashboard'))

// Courses, campus and the Markdown renderer share one chunk, loaded on demand.
const coursePage = (name: keyof typeof CoursePages) => {
  const Page = lazy(async () => ({ default: (await import('./courses/pages'))[name] as ComponentType }))
  return (
    <Suspense fallback={<p role="status">Cargando…</p>}>
      <Page />
    </Suspense>
  )
}
/** Opened by a purchase. */
const PRACTICE_ROUTES: { path: string; element: ReactNode; only?: string }[] = [
  {
    path: 'panel/:certId',
    element: (
      <Suspense fallback={<p role="status">Cargando panel…</p>}>
        <Dashboard />
      </Suspense>
    ),
  },
  { path: 'practica', element: <Practica /> },
  { path: 'quiz/:certId', element: <Quiz /> },
  { path: 'simulacro', element: <Simulacro /> },
  { path: 'centro-estudio', element: <CentroEstudio /> },
  { path: 'flashcards', element: <Flashcards /> },
  { path: 'formulas-pmp', element: <FormulasPMP />, only: 'pmp-2026' },
  { path: 'progreso', element: <Progreso /> },
  { path: 'historial', element: <Historial /> },
]
const COURSE_ROUTES = [
  { path: 'cursos', element: coursePage('Cursos') },
  { path: 'cursos/:courseId', element: coursePage('CursoFicha') },
  { path: 'certificaciones/:certId', element: coursePage('CertificacionFicha') },
  { path: 'paquetes', element: coursePage('Paquetes') },
  { path: 'contacto', element: coursePage('Contacto') },
  { path: 'condiciones', element: coursePage('Condiciones') },
  { path: 'ingresar', element: coursePage('Ingresar') },
  { path: 'compra/resultado', element: coursePage('CompraResultado') },
  { path: 'mi-espacio/:section?', element: coursePage('MiEspacio') },
  { path: 'campus/:courseId', element: coursePage('CampusCurso') },
  { path: 'campus/:courseId/leccion/:lessonId', element: coursePage('CampusLeccion') },
  { path: 'campus/:courseId/bloque/:blockId', element: coursePage('CampusBloque') },
  { path: 'campus/:courseId/evaluacion/:assessmentId', element: coursePage('CampusEvaluacion') },
  { path: 'certificado/:certificateId', element: coursePage('Verificar') },
]

export default function App() {
  return (
    <ThemeProvider>
      <AccessProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Inicio />} />
            <Route path="certificaciones" element={<Certificaciones />} />
            {PRACTICE_ROUTES.map((r) => (
              <Route key={r.path} path={r.path} element={<RequirePractice only={r.only}>{r.element}</RequirePractice>} />
            ))}
            <Route path="mi-estudio" element={<Navigate to="/centro-estudio" replace />} />
            <Route path="campus" element={<Navigate to="/mi-espacio" replace />} />
            <Route path="calificaciones" element={<Navigate to="/mi-espacio/calificaciones" replace />} />
            <Route path="configuracion" element={<Configuracion />} />
            {COURSE_ROUTES.map((r) => (
              <Route key={r.path} path={r.path} element={r.element} />
            ))}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AccessProvider>
    </ThemeProvider>
  )
}

