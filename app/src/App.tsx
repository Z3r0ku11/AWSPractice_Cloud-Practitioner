import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Certificaciones from './pages/Certificaciones'
import Configuracion from './pages/Configuracion'
import Historial from './pages/Historial'
import Inicio from './pages/Inicio'
import NotFound from './pages/NotFound'
import Practica from './pages/Practica'
import Progreso from './pages/Progreso'
import Proximamente from './pages/Proximamente'
import Quiz from './pages/Quiz'
import { ThemeProvider } from './state/ThemeProvider'

// Recharts is large; the dashboard is loaded on demand.
const Dashboard = lazy(() => import('./pages/Dashboard'))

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
          <Route path="mi-estudio" element={<Proximamente title="Mi estudio" />} />
          <Route path="guia-examen" element={<Proximamente title="Guía del examen" />} />
          <Route path="progreso" element={<Progreso />} />
          <Route path="historial" element={<Historial />} />
          <Route path="configuracion" element={<Configuracion />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ThemeProvider>
  )
}

