import { NO_DATA } from '../lib/format'

interface Props {
  /** Text of the disabled start button, e.g. "Comenzar práctica". */
  action: string
  /** Optional certification code when only one certification is concerned. */
  code?: string
}

/**
 * Shown by every activity page while no certification has an ACTIVE bank. The start button is disabled and the
 * reason is written next to it; there is no navigation and no question count.
 */
export default function BankInPreparation({ action, code }: Props) {
  const reasonId = 'sin-contenido'
  return (
    <section className="card stack" aria-label="Banco en preparación">
      <p className="notice">
        <strong>Banco en preparación</strong>
        {code ? ` para ${code}` : ''}. {NO_DATA}: todavía no hay preguntas activas en español.
      </p>
      <div>
        <button type="button" className="btn btn-primary" disabled aria-describedby={reasonId}>
          {action}
        </button>
      </div>
      <p id={reasonId} className="muted">
        No se puede comenzar porque no hay contenido suficiente. El botón se habilita cuando exista un banco
        activo con preguntas.
      </p>
    </section>
  )
}
