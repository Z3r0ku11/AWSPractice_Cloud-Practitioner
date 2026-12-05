import { certifications } from '../certifications'
import CertCard from '../components/CertCard'
import { useCatalogCounts } from '../hooks/useData'
import { loadProgress } from '../services/storage'

interface Props {
  detailed?: boolean
}

/** Catalog of certifications with real counts. Used by Inicio (cards) and Certificaciones (detail). */
export default function Catalog({ detailed = false }: Props) {
  const counts = useCatalogCounts()
  return (
    <>
      {counts.status === 'error' && (
        <p role="alert" className="notice notice-bad">
          No se pudieron cargar los conteos del catálogo: {counts.message}
        </p>
      )}
      {counts.status === 'loading' && <p role="status">Cargando catálogo…</p>}
      <div className="grid">
        {certifications.map((cert) => {
          const total = counts.status === 'ready' ? (counts.data.certifications[cert.id]?.total ?? null) : null
          const answered = Object.keys(loadProgress(cert.id).stats).length
          return (
            <CertCard
              key={cert.id}
              cert={cert}
              total={total}
              answered={answered}
              showDomains={detailed}
              error={counts.status === 'error' ? counts.message : null}
              onRetry={counts.status === 'error' ? counts.retry : undefined}
            />
          )
        })}
      </div>
    </>
  )
}

