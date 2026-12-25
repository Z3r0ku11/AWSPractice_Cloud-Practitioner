import { certifications } from '../certifications'
import { resolveCert } from '../lib/activeBank'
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
      <div className={detailed ? 'grid grid-wide' : 'grid'}>
        {certifications.map((cert) => {
          const data = counts.status === 'ready' ? counts.data : null
          const resolved = resolveCert(cert, data)
          // A certification missing from the counts has 0 active questions; unknown only while loading or on error.
          const total = data ? resolved.activeTotal : null
          // Progress of the active bank only; legacy results are never counted here.
          const answered = resolved.scope ? Object.keys(loadProgress(cert.id, undefined, resolved.scope).stats).length : 0
          return (
            <CertCard
              key={cert.id}
              cert={resolved}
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

