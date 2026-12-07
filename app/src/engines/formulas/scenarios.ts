import { createRng, type Rng } from '../quiz/rng'
import * as f from './calc'
import { schedule, type Activity } from './network'

export const FORMULA_IDS = [
  'PV',
  'EV',
  'AC',
  'BAC',
  'CV',
  'SV',
  'CPI',
  'SPI',
  'EAC',
  'ETC',
  'VAC',
  'TCPI',
  'PERT',
  'RUTA_CRITICA',
  'HOLGURA',
  'EMV',
] as const
export type FormulaId = (typeof FORMULA_IDS)[number]

export interface FormulaInfo {
  id: FormulaId
  name: string
  expression: string
}

export const FORMULAS: readonly FormulaInfo[] = [
  { id: 'PV', name: 'Valor planificado (PV)', expression: 'PV = % planificado × BAC' },
  { id: 'EV', name: 'Valor ganado (EV)', expression: 'EV = % real completado × BAC' },
  { id: 'AC', name: 'Costo real (AC)', expression: 'AC = EV − CV' },
  { id: 'BAC', name: 'Presupuesto al finalizar (BAC)', expression: 'BAC = EV ÷ % real completado' },
  { id: 'CV', name: 'Variación del costo (CV)', expression: 'CV = EV − AC' },
  { id: 'SV', name: 'Variación del cronograma (SV)', expression: 'SV = EV − PV' },
  { id: 'CPI', name: 'Índice de desempeño del costo (CPI)', expression: 'CPI = EV ÷ AC' },
  { id: 'SPI', name: 'Índice de desempeño del cronograma (SPI)', expression: 'SPI = EV ÷ PV' },
  {
    id: 'EAC',
    name: 'Estimación al finalizar (EAC)',
    expression: 'EAC = BAC ÷ CPI (tendencia típica) o EAC = AC + (BAC − EV) (variación atípica)',
  },
  { id: 'ETC', name: 'Estimación hasta finalizar (ETC)', expression: 'ETC = EAC − AC' },
  { id: 'VAC', name: 'Variación al finalizar (VAC)', expression: 'VAC = BAC − EAC' },
  { id: 'TCPI', name: 'Índice de desempeño para completar (TCPI)', expression: 'TCPI = (BAC − EV) ÷ (BAC − AC)' },
  { id: 'PERT', name: 'Estimación de tres puntos (PERT)', expression: 'E = (O + 4M + P) ÷ 6' },
  {
    id: 'RUTA_CRITICA',
    name: 'Ruta crítica',
    expression: 'Camino más largo de la red; duración = mayor EF (final temprano)',
  },
  { id: 'HOLGURA', name: 'Holgura total', expression: 'Holgura = LS − ES = LF − EF' },
  { id: 'EMV', name: 'Valor monetario esperado (EMV)', expression: 'EMV = Σ (probabilidad × impacto)' },
]

export interface Scenario {
  formula: FormulaId
  seed: number
  /** Context and given values, in Spanish. */
  statement: string
  question: string
  answer: number
  /** Decimals the learner should give; the accepted error is half of the last decimal. */
  decimals: number
  unit: 'USD' | 'índice' | 'días' | ''
  /** Worked solution, in Spanish. */
  steps: string[]
  /** Activities shown for the critical path and float scenarios. */
  network: Activity[] | null
}

const int = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1))
const pick = <T>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)]
const money = (n: number) => `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`
const num = (n: number, d = 2) => n.toFixed(d).replace('.', ',')

const INDEX_RATIOS = [0.75, 0.8, 0.9, 1.2, 1.25] as const

/** Reproducible scenario: the same formula and seed always give the same values. */
export function generateScenario(formula: FormulaId, seed: number): Scenario {
  const rng = createRng(seed)
  const base = { formula, seed, network: null as Activity[] | null }
  switch (formula) {
    case 'PV':
    case 'EV': {
      const bac = int(rng, 4, 20) * 10000
      const pct = int(rng, 2, 16) * 5
      const answer = (bac * pct) / 100
      const isPv = formula === 'PV'
      return {
        ...base,
        statement: `Un proyecto tiene un presupuesto al finalizar (BAC) de ${money(bac)}. ${
          isPv
            ? `Según el cronograma, a la fecha de corte debía estar completado el ${pct} % del trabajo.`
            : `A la fecha de corte se ha completado realmente el ${pct} % del trabajo.`
        }`,
        question: isPv ? '¿Cuál es el valor planificado (PV)?' : '¿Cuál es el valor ganado (EV)?',
        answer,
        decimals: 0,
        unit: 'USD',
        steps: [isPv ? 'PV = % planificado × BAC' : 'EV = % real completado × BAC', `${pct} % × ${money(bac)} = ${money(answer)}`],
      }
    }
    case 'AC': {
      const evValue = int(rng, 5, 30) * 1000
      const cvValue = pick(rng, [-1, 1]) * int(rng, 1, 4) * 1000
      const answer = evValue - cvValue
      return {
        ...base,
        statement: `El valor ganado (EV) es ${money(evValue)} y la variación del costo (CV) es ${money(cvValue)}.`,
        question: '¿Cuál es el costo real (AC)?',
        answer,
        decimals: 0,
        unit: 'USD',
        steps: ['CV = EV − AC, por lo tanto AC = EV − CV', `${money(evValue)} − (${money(cvValue)}) = ${money(answer)}`],
      }
    }
    case 'BAC': {
      const bac = int(rng, 4, 20) * 10000
      const pct = pick(rng, [20, 25, 40, 50, 60, 75, 80])
      const evValue = (bac * pct) / 100
      return {
        ...base,
        statement: `El valor ganado (EV) es ${money(evValue)} y corresponde a un ${pct} % del trabajo realmente completado.`,
        question: '¿Cuál es el presupuesto al finalizar (BAC)?',
        answer: bac,
        decimals: 0,
        unit: 'USD',
        steps: ['EV = % real completado × BAC, por lo tanto BAC = EV ÷ %', `${money(evValue)} ÷ ${pct} % = ${money(bac)}`],
      }
    }
    case 'CV':
    case 'SV': {
      const evValue = int(rng, 8, 40) * 1000
      const other = evValue + pick(rng, [-1, 1]) * int(rng, 1, 6) * 1000
      const isCv = formula === 'CV'
      const answer = evValue - other
      return {
        ...base,
        statement: `El valor ganado (EV) es ${money(evValue)} y ${isCv ? 'el costo real (AC)' : 'el valor planificado (PV)'} es ${money(other)}.`,
        question: isCv ? '¿Cuál es la variación del costo (CV)?' : '¿Cuál es la variación del cronograma (SV)?',
        answer,
        decimals: 0,
        unit: 'USD',
        steps: [
          isCv ? 'CV = EV − AC' : 'SV = EV − PV',
          `${money(evValue)} − ${money(other)} = ${money(answer)}`,
          answer < 0 ? (isCv ? 'Negativo: sobrecosto.' : 'Negativo: retraso.') : answer > 0 ? (isCv ? 'Positivo: ahorro.' : 'Positivo: adelanto.') : 'Cero: en línea con lo previsto.',
        ],
      }
    }
    case 'CPI':
    case 'SPI': {
      const divisor = 5000 * int(rng, 2, 10)
      const ratio = pick(rng, INDEX_RATIOS)
      const evValue = Math.round(divisor * ratio)
      const isCpi = formula === 'CPI'
      const answer = evValue / divisor
      return {
        ...base,
        statement: `El valor ganado (EV) es ${money(evValue)} y ${isCpi ? 'el costo real (AC)' : 'el valor planificado (PV)'} es ${money(divisor)}.`,
        question: isCpi ? '¿Cuál es el índice de desempeño del costo (CPI)? Responde con 2 decimales.' : '¿Cuál es el índice de desempeño del cronograma (SPI)? Responde con 2 decimales.',
        answer,
        decimals: 2,
        unit: 'índice',
        steps: [
          isCpi ? 'CPI = EV ÷ AC' : 'SPI = EV ÷ PV',
          `${money(evValue)} ÷ ${money(divisor)} = ${num(answer)}`,
          answer < 1 ? (isCpi ? 'Menor que 1: se gasta más de lo ganado.' : 'Menor que 1: avance más lento que el planificado.') : answer > 1 ? (isCpi ? 'Mayor que 1: eficiencia en costos.' : 'Mayor que 1: avance más rápido que el planificado.') : 'Igual a 1: según lo previsto.',
        ],
      }
    }
    case 'EAC': {
      const ac = 5000 * int(rng, 2, 10)
      const ratio = pick(rng, INDEX_RATIOS)
      const evValue = Math.round(ac * ratio)
      const bac = (Math.ceil(evValue / 10000) + int(rng, 1, 5)) * 10000
      const typical = pick(rng, [true, false])
      const answer = typical ? bac / (evValue / ac) : ac + (bac - evValue)
      return {
        ...base,
        statement: `BAC = ${money(bac)}, EV = ${money(evValue)} y AC = ${money(ac)}. ${
          typical
            ? 'Se espera que el desempeño de costos actual continúe hasta el final del proyecto.'
            : 'La variación de costos se debe a un hecho aislado que no se repetirá.'
        }`,
        question: '¿Cuál es la estimación al finalizar (EAC)? Redondea al dólar.',
        answer,
        decimals: 0,
        unit: 'USD',
        steps: typical
          ? ['CPI = EV ÷ AC = ' + num(evValue / ac), 'EAC = BAC ÷ CPI', `${money(bac)} ÷ ${num(evValue / ac)} = ${money(answer)}`]
          : ['EAC = AC + (BAC − EV)', `${money(ac)} + (${money(bac)} − ${money(evValue)}) = ${money(answer)}`],
      }
    }
    case 'ETC': {
      const eac = int(rng, 6, 30) * 10000
      const ac = Math.round(eac * pick(rng, [0.3, 0.4, 0.5, 0.6]))
      return {
        ...base,
        statement: `La estimación al finalizar (EAC) es ${money(eac)} y el costo real acumulado (AC) es ${money(ac)}.`,
        question: '¿Cuál es la estimación hasta finalizar (ETC)?',
        answer: eac - ac,
        decimals: 0,
        unit: 'USD',
        steps: ['ETC = EAC − AC', `${money(eac)} − ${money(ac)} = ${money(eac - ac)}`],
      }
    }
    case 'VAC': {
      const bac = int(rng, 6, 24) * 10000
      const eac = bac + pick(rng, [-1, 1]) * int(rng, 1, 6) * 5000
      return {
        ...base,
        statement: `El presupuesto al finalizar (BAC) es ${money(bac)} y la estimación al finalizar (EAC) es ${money(eac)}.`,
        question: '¿Cuál es la variación al finalizar (VAC)?',
        answer: bac - eac,
        decimals: 0,
        unit: 'USD',
        steps: [
          'VAC = BAC − EAC',
          `${money(bac)} − ${money(eac)} = ${money(bac - eac)}`,
          bac - eac < 0 ? 'Negativo: se prevé superar el presupuesto.' : 'Positivo: se prevé terminar por debajo del presupuesto.',
        ],
      }
    }
    case 'TCPI': {
      const bac = int(rng, 5, 20) * 10000
      const evValue = Math.round(bac * pick(rng, [0.3, 0.4, 0.5, 0.6]))
      const ac = Math.round(evValue * pick(rng, [0.9, 1.1, 1.2, 1.25]))
      const answer = (bac - evValue) / (bac - ac)
      return {
        ...base,
        statement: `BAC = ${money(bac)}, EV = ${money(evValue)} y AC = ${money(ac)}. Se quiere terminar dentro del presupuesto original.`,
        question: '¿Cuál es el índice de desempeño para completar (TCPI) basado en el BAC? Responde con 2 decimales.',
        answer,
        decimals: 2,
        unit: 'índice',
        steps: [
          'TCPI = (BAC − EV) ÷ (BAC − AC)',
          `(${money(bac)} − ${money(evValue)}) ÷ (${money(bac)} − ${money(ac)}) = ${num(answer)}`,
          answer > 1 ? 'Mayor que 1: hay que trabajar con más eficiencia que hasta ahora.' : 'Menor o igual que 1: el trabajo restante es alcanzable con el ritmo actual.',
        ],
      }
    }
    case 'PERT': {
      const o = int(rng, 2, 10)
      const m = o + int(rng, 1, 6)
      const p = m + int(rng, 2, 12)
      const answer = (o + 4 * m + p) / 6
      return {
        ...base,
        statement: `Una actividad tiene una estimación optimista de ${o} días, más probable de ${m} días y pesimista de ${p} días.`,
        question: '¿Cuál es la duración esperada con la fórmula PERT? Responde con 2 decimales.',
        answer,
        decimals: 2,
        unit: 'días',
        steps: ['E = (O + 4M + P) ÷ 6', `(${o} + 4 × ${m} + ${p}) ÷ 6 = ${num(answer)} días`, `Desviación estándar = (P − O) ÷ 6 = ${num((p - o) / 6)} días`],
      }
    }
    case 'EMV': {
      const threats = [1, 2].map(() => ({ probability: int(rng, 1, 6) * 5, impact: -int(rng, 1, 10) * 5000 }))
      const opportunity = { probability: int(rng, 1, 6) * 5, impact: int(rng, 1, 8) * 5000 }
      const risks = [...threats, opportunity]
      const answer = f.emv(risks.map((r) => ({ probability: r.probability / 100, impact: r.impact }))) as number
      return {
        ...base,
        statement: `El registro de riesgos incluye: ${risks
          .map((r, i) => `riesgo ${i + 1} (${r.impact < 0 ? 'amenaza' : 'oportunidad'}): probabilidad ${r.probability} %, impacto ${money(r.impact)}`)
          .join('; ')}.`,
        question: '¿Cuál es el valor monetario esperado (EMV) total? Redondea al dólar.',
        answer,
        decimals: 0,
        unit: 'USD',
        steps: ['EMV = Σ (probabilidad × impacto)', ...risks.map((r, i) => `Riesgo ${i + 1}: ${r.probability} % × ${money(r.impact)} = ${money((r.probability * r.impact) / 100)}`), `Total = ${money(answer)}`],
      }
    }
    case 'RUTA_CRITICA':
    case 'HOLGURA':
      return networkScenario(formula, seed, rng)
  }
}

const TEMPLATES: readonly (readonly [string, readonly string[]][])[] = [
  [['A', []], ['B', ['A']], ['C', ['A']], ['D', ['B', 'C']], ['E', ['D']]],
  [['A', []], ['B', ['A']], ['C', ['A']], ['D', ['B']], ['E', ['C']], ['F', ['D', 'E']]],
  [['A', []], ['B', []], ['C', ['A']], ['D', ['A', 'B']], ['E', ['C', 'D']]],
]

function networkScenario(formula: 'RUTA_CRITICA' | 'HOLGURA', seed: number, rng: Rng): Scenario {
  const template = pick(rng, TEMPLATES)
  let activities: Activity[] = []
  let plan = null as ReturnType<typeof schedule>
  // A float question needs at least one non-critical activity; redraw the durations until there is one.
  for (let attempt = 0; attempt < 50; attempt += 1) {
    activities = template.map(([id, predecessors]) => ({ id, duration: int(rng, 2, 9), predecessors }))
    plan = schedule(activities)
    if (plan && (formula === 'RUTA_CRITICA' || plan.activities.some((a) => a.float > 0))) break
  }
  const result = plan as NonNullable<typeof plan>
  const list = activities
    .map((a) => `${a.id}: ${a.duration} días, ${a.predecessors.length ? `predecesoras ${a.predecessors.join(' y ')}` : 'sin predecesoras'}`)
    .join('. ')
  const common = {
    formula,
    seed,
    network: activities,
    decimals: 0,
    unit: 'días' as const,
  }
  if (formula === 'RUTA_CRITICA') {
    return {
      ...common,
      statement: `Red de actividades con dependencias fin a inicio y sin retrasos. ${list}.`,
      question: '¿Cuál es la duración de la ruta crítica, en días?',
      answer: result.duration,
      steps: [
        'Suma las duraciones de cada camino y elige el más largo.',
        `Ruta crítica: ${result.criticalPath.join(' → ')}`,
        `Duración del proyecto = ${result.duration} días`,
      ],
    }
  }
  const target = result.activities.find((a) => a.float > 0) ?? result.activities[0]
  return {
    ...common,
    statement: `Red de actividades con dependencias fin a inicio y sin retrasos. ${list}.`,
    question: `¿Cuál es la holgura total de la actividad ${target.id}, en días?`,
    answer: target.float,
    steps: [
      `Pasada hacia adelante: ES = ${target.earlyStart}, EF = ${target.earlyFinish}.`,
      `Pasada hacia atrás: LS = ${target.lateStart}, LF = ${target.lateFinish}.`,
      `Holgura = LS − ES = ${target.lateStart} − ${target.earlyStart} = ${target.float} días`,
      `Duración del proyecto: ${result.duration} días. Ruta crítica: ${result.criticalPath.join(' → ')}.`,
    ],
  }
}

/** Accepts "12,5", "12.5" and surrounding spaces. Returns null for anything else. */
export function parseNumber(text: string): number | null {
  const t = text.trim().replace(/\s/g, '').replace(',', '.')
  if (!/^[-+−]?\d+(\.\d+)?$/.test(t)) return null
  const n = Number(t.replace('−', '-'))
  return Number.isFinite(n) ? n : null
}

/** Correct when the value is within half of the last requested decimal. */
export function isCorrect(scenario: Pick<Scenario, 'answer' | 'decimals'>, value: number | null): boolean {
  if (value === null) return false
  return Math.abs(value - scenario.answer) <= 0.5 * 10 ** -scenario.decimals + 1e-9
}

export function formatAnswer(scenario: Pick<Scenario, 'answer' | 'decimals' | 'unit'>): string {
  const v = scenario.answer.toFixed(scenario.decimals).replace('.', ',')
  return scenario.unit === 'USD' ? `$${v}` : scenario.unit === 'días' ? `${v} días` : v
}
