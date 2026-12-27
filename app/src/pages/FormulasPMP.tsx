import { useState, type FormEvent } from 'react'
import {
  FORMULAS,
  formatAnswer,
  generateScenario,
  isCorrect,
  parseNumber,
  type FormulaId,
} from '../engines/formulas'

type Feedback = { kind: 'ok' } | { kind: 'bad' } | { kind: 'invalid' } | null

export default function FormulasPMP() {
  const [formula, setFormula] = useState<FormulaId>('CPI')
  const [seed, setSeed] = useState(1)
  const [seedText, setSeedText] = useState('1')
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState<Feedback>(null)
  const [solution, setSolution] = useState(false)
  const [tries, setTries] = useState(0)
  const [hits, setHits] = useState(0)

  const scenario = generateScenario(formula, seed)
  const info = FORMULAS.find((f) => f.id === formula)

  const reset = (nextFormula: FormulaId, nextSeed: number) => {
    setFormula(nextFormula)
    setSeed(nextSeed)
    setSeedText(String(nextSeed))
    setAnswer('')
    setFeedback(null)
    setSolution(false)
  }

  const check = (e: FormEvent) => {
    e.preventDefault()
    const value = parseNumber(answer)
    if (value === null) {
      setFeedback({ kind: 'invalid' })
      return
    }
    const ok = isCorrect(scenario, value)
    setFeedback({ kind: ok ? 'ok' : 'bad' })
    if (!solution) {
      setTries((n) => n + 1)
      if (ok) setHits((n) => n + 1)
    }
  }

  const useSeed = () => {
    const n = Number.parseInt(seedText, 10)
    if (Number.isInteger(n) && n >= 0 && n < 2 ** 31) reset(formula, n)
  }

  return (
    <div className="stack narrow">
      <h1>Fórmulas PMP</h1>
      <p className="muted">
        Practica los cálculos de valor ganado, estimación, ruta crítica y riesgo con escenarios reproducibles. Los
        números son ficticios y no provienen del examen real.
      </p>

      <section className="card stack" aria-labelledby="entrenador">
        <h2 id="entrenador">Entrenador</h2>
        <div className="field">
          <label htmlFor="formula">Fórmula</label>
          <select id="formula" value={formula} onChange={(e) => reset(e.target.value as FormulaId, seed)}>
            {FORMULAS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
        <p className="muted">{info?.expression}</p>

        <section className="stack" aria-label="Escenario">
          <p>{scenario.statement}</p>
          {scenario.network && (
            <div className="table-wrap">
              <table>
                <caption className="visually-hidden">Actividades de la red</caption>
                <thead>
                  <tr>
                    <th scope="col">Actividad</th>
                    <th scope="col">Duración (días)</th>
                    <th scope="col">Predecesoras</th>
                  </tr>
                </thead>
                <tbody>
                  {scenario.network.map((a) => (
                    <tr key={a.id}>
                      <th scope="row">{a.id}</th>
                      <td>{a.duration}</td>
                      <td>{a.predecessors.length ? a.predecessors.join(', ') : 'Ninguna'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p>
            <strong>{scenario.question}</strong>
          </p>
        </section>

        <form onSubmit={check} noValidate className="stack" aria-label="Responder">
          <div className="field">
            <label htmlFor="respuesta">
              Tu respuesta{scenario.unit === 'USD' ? ' (en dólares)' : scenario.unit === 'días' ? ' (en días)' : ''}
            </label>
            <input
              id="respuesta"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
            />
          </div>
          <div className="row">
            <button type="submit" className="btn btn-primary">
              Comprobar
            </button>
            <button type="button" className="btn" onClick={() => setSolution(true)}>
              Ver solución
            </button>
            <button type="button" className="btn" onClick={() => reset(formula, Math.floor(Math.random() * 2 ** 31))}>
              Nuevo escenario
            </button>
          </div>
        </form>

        {feedback?.kind === 'ok' && (
          <p role="status" className="notice notice-ok">
            Correcto.
          </p>
        )}
        {feedback?.kind === 'bad' && (
          <p role="status" className="notice notice-bad">
            Incorrecto. Revisa la fórmula e inténtalo de nuevo, o abre la solución.
          </p>
        )}
        {feedback?.kind === 'invalid' && (
          <p role="alert" className="notice notice-bad">
            Escribe un número, por ejemplo 0,83 o 12500.
          </p>
        )}

        {solution && (
          <section aria-labelledby="solucion" className="notice stack">
            <h3 id="solucion">Solución</h3>
            <ol>
              {scenario.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <p>
              <strong>Respuesta: {formatAnswer(scenario)}</strong>
            </p>
          </section>
        )}

        <div className="row">
          <div className="field">
            <label htmlFor="semilla">Semilla del escenario</label>
            <input
              id="semilla"
              type="number"
              min={0}
              value={seedText}
              onChange={(e) => setSeedText(e.target.value)}
            />
          </div>
          <button type="button" className="btn" onClick={useSeed}>
            Usar semilla
          </button>
        </div>
        <p className="muted">
          Misma fórmula y misma semilla dan siempre el mismo escenario. Aciertos en esta sesión: {hits} de {tries}.
        </p>
      </section>

      <section aria-labelledby="resumen-formulas">
        <h2 id="resumen-formulas">Resumen de fórmulas</h2>
        <div className="table-wrap">
          <table>
            <caption className="visually-hidden">Fórmulas</caption>
            <thead>
              <tr>
                <th scope="col">Concepto</th>
                <th scope="col">Fórmula</th>
              </tr>
            </thead>
            <tbody>
              {FORMULAS.map((f) => (
                <tr key={f.id}>
                  <th scope="row">{f.name}</th>
                  <td>{f.expression}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
