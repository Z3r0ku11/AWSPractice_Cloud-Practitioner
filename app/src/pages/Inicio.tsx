import Catalog from '../components/Catalog'

export default function Inicio() {
  return (
    <div className="stack">
      <section>
        <h1>Inicio</h1>
        <p>
          Practica para certificaciones de AWS y PMI con bancos de preguntas con licencia verificada. Cada
          certificación tiene su propio progreso e historial.
        </p>
      </section>
      <section aria-labelledby="catalogo">
        <h2 id="catalogo">Certificaciones</h2>
        <Catalog />
      </section>
    </div>
  )
}
