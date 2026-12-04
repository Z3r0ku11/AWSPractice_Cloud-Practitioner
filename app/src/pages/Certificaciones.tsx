import Catalog from '../components/Catalog'

export default function Certificaciones() {
  return (
    <div className="stack">
      <h1>Certificaciones</h1>
      <p className="muted">
        Los conteos corresponden a preguntas autorizadas para publicación. Las preguntas en cuarentena no se muestran.
      </p>
      <Catalog detailed />
    </div>
  )
}
