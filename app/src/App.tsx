import { lazy, Suspense, type ComponentType } from 'react'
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
import Proximamente from './pages/Proximamente'
import Quiz from './pages/Quiz'
import Simulacro from './pages/Simulacro'
import type * as CoursePages from './courses/pages'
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
const COURSE_ROUTES = [
  { path: 'cursos', element: coursePage('Cursos') },
  { path: 'cursos/:courseId', element: coursePage('CursoFicha') },
  { path: 'ingresar', element: coursePage('Ingresar') },
  { path: 'compra/resultado', element: coursePage('CompraResultado') },
  { path: 'campus', element: coursePage('Campus') },
  { path: 'campus/:courseId', element: coursePage('CampusCurso') },
  { path: 'campus/:courseId/leccion/:lessonId', element: coursePage('CampusLeccion') },
  { path: 'campus/:courseId/evaluacion/:assessmentId', element: coursePage('CampusEvaluacion') },
  { path: 'certificado/:certificateId', element: coursePage('Verificar') },
]

export default function App() {
  return (
    <ThemeProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="certificaciones" element={<Certificaciones />} />
          <Route
            path="certificaciones/:certId"
            element={
              <Suspense fallback={<p role="status">Cargando panel…</p>}>
                <Dashboard />
              </Suspense>
            }
          />
          <Route path="practica" element={<Practica />} />
          <Route path="quiz/:certId" element={<Quiz />} />
          <Route path="simulacro" element={<Simulacro />} />
          <Route path="centro-estudio" element={<CentroEstudio />} />
          <Route path="flashcards" element={<Flashcards />} />
          <Route path="formulas-pmp" element={<FormulasPMP />} />
          <Route path="mi-estudio" element={<Navigate to="/centro-estudio" replace />} />
          <Route path="guia-examen" element={<Proximamente title="Guía del examen" />} />
          <Route path="progreso" element={<Progreso />} />
          <Route path="historial" element={<Historial />} />
          <Route path="configuracion" element={<Configuracion />} />
          {COURSE_ROUTES.map((r) => (
            <Route key={r.path} path={r.path} element={r.element} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ThemeProvider>
  )
}

