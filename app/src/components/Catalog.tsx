import { certifications } from '../certifications'
import CertCard from '../components/CertCard'
import { coursesConfig } from '../courses/config'
import { soldCount } from '../courses/practiceCount'
import type { CatalogResponse } from '../courses/types'
import { useApi } from '../courses/useApi'
import { useCatalogCounts } from '../hooks/useData'
import { resolveCert } from '../lib/activeBank'

/** Practice tests sold without a course, with the real question counts. */
export default function Catalog() {
  const counts = useCatalogCounts()
  const catalog = useApi<CatalogResponse>(coursesConfig.apiUrl ? '/api/catalog' : null)
  return (
    <>
      {counts.status === 'error' && (
        <p role="alert" className="notice notice-bad">
          No se pudieron cargar los conteos del catálogo: {counts.message}
        </p>
      )}
      {counts.status === 'loading' && <p role="status">Cargando catálogo…</p>}
      <div className="grid">
        {certifications.map((cert) => (
          <CertCard
            key={cert.id}
            cert={cert}
            // A certification missing from the counts has 0 active questions; unknown only while loading or on error.
            total={counts.status === 'ready' ? soldCount(catalog, cert.id, resolveCert(cert, counts.data).activeTotal) : null}
            error={counts.status === 'error' ? counts.message : null}
            onRetry={counts.status === 'error' ? counts.retry : undefined}
          />
        ))}
      </div>
    </>
  )
}
