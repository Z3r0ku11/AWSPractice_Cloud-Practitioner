import Catalog from '../components/Catalog'

export default function Certificaciones() {
  return (
    <div className="stack">
      <h1>Certificaciones</h1>
      <p className="lead">
        Practica con preguntas en español. Cada certificación guarda su propio progreso e historial.
      </p>
      <h2 className="visually-hidden">Catálogo</h2>
      <Catalog detailed />
    </div>
  )
}
