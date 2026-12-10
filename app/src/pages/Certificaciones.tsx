import Catalog from '../components/Catalog'

export default function Certificaciones() {
  return (
    <div className="stack">
      <h1>Certificaciones</h1>
      <p className="muted">
        Los conteos corresponden solo a preguntas activas de bancos en español autorizados. Los bancos desactivados, archivados y en cuarentena no se cuentan.
      </p>
      <Catalog detailed />
    </div>
  )
}
