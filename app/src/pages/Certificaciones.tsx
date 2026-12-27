import Catalog from '../components/Catalog'

export default function Certificaciones() {
  return (
    <div className="stack">
      <h1>Certificaciones</h1>
      <p className="lead">
        ¿Ya estudiaste y solo quieres practicar? Compra las pruebas de tu certificación, sin tomar un curso.
      </p>
      <h2 className="visually-hidden">Pruebas de práctica</h2>
      <Catalog />
    </div>
  )
}
