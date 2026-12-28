import { useState, type FormEvent } from 'react'
import { capitalize } from '../lib/format'
import { BlockItems } from './Blocks'
import styles from './CourseIndex.module.css'
import { formatDate, formatLongDay, formatShortDay, today } from './format'
import { request } from './http'
import { Group } from './IndexParts'
import { minutesText } from './outlines'
import { blockDone, courseBlocks, minutesOf, tally, timeText, type BlockContext } from './planBlocks'
import form from './PersonalPlan.module.css'
import {
  addDays,
  limitOf,
  PLAN_MONTHS,
  schedule,
  shortestDay,
  suggest,
  TIME_OPTIONS,
  weekdayOf,
  type PlanSettings,
} from './planSchedule'
import type { PersonalPlan as Plan, PlanBlock } from './types'

const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
const daysText = (weekdays: readonly number[]) =>
  new Intl.ListFormat('es-CL').format([...weekdays].sort().map((d) => WEEKDAYS[d - 1]))

interface Props {
  plan: Plan | null
  context: BlockContext
  onSaved: (plan: Plan) => void
}

/** The calendar of the person: made here, checked and saved by the API. */
export default function PersonalPlan({ plan, context, onSaved }: Props) {
  const [editing, setEditing] = useState(false)
  const blocks = courseBlocks(context.data)
  const pending = blocks.filter((b) => !blockDone(b, context))
  const now = today()

  if (!plan) {
    return (
      <PlanForm key="new" context={context} plan={null} pending={pending} onSaved={onSaved}>
        <h3>Arma tu plan</h3>
        <p>Elige cuándo empiezas, qué días estudias y cuánto tiempo. Repartimos el curso en un calendario de {PLAN_MONTHS} meses como máximo. Es una referencia para avanzar: el curso no vence.</p>
      </PlanForm>
    )
  }

  const pendingIds = new Set(pending.map((b) => b.blockId))
  const late = plan.days.filter((d) => d.date < now).flatMap((d) => d.blockIds).filter((id) => pendingIds.has(id)).length
  const over = now > plan.limitDate
  const end = plan.days.filter((d) => d.blockIds.some((id) => pendingIds.has(id))).at(-1)?.date

  return (
    <div className="stack">
      <div className={`card ${form.summary}`}>
        <div>
          <h3>{end === undefined ? 'Completaste todos los bloques' : `Terminas el ${formatLongDay(end)}`}</h3>
          <p className="muted">
            {capitalize(daysText(plan.weekdays))}, {minutesText(plan.minutesPerDay)} por día. Este plan puede llegar hasta el{' '}
            {formatDate(plan.limitDate)}; el curso no vence.
          </p>
        </div>
        {end !== undefined && !editing && (
          <button type="button" className="btn" onClick={() => setEditing(true)}>
            {over ? 'Armar un plan nuevo' : 'Cambiar mi plan'}
          </button>
        )}
      </div>
      {end !== undefined && over ? (
        <p className="notice notice-info">
          Los {PLAN_MONTHS} meses de tu plan terminaron, pero el curso no vence. Sigue con lo pendiente o arma un plan nuevo.
        </p>
      ) : (
        late > 0 &&
        !editing && (
          <div className={`notice notice-info ${form.summary}`}>
            <p>
              Tienes {late} {late === 1 ? 'bloque atrasado' : 'bloques atrasados'}. Podemos repartir lo pendiente desde hoy.
            </p>
            <button type="button" className="btn" onClick={() => setEditing(true)}>
              Reacomodar lo pendiente
            </button>
          </div>
        )
      )}
      {editing && (
        <PlanForm
          context={context}
          plan={plan}
          pending={pending}
          onSaved={(saved) => {
            setEditing(false)
            onSaved(saved)
          }}
          onCancel={() => setEditing(false)}
        >
          <h3>{over ? 'Armar un plan nuevo' : 'Cambiar mi plan'}</h3>
          <p>Lo que ya hiciste queda en su día. Solo se reparte lo pendiente.</p>
        </PlanForm>
      )}
      <Agenda key={plan.days.map((d) => d.date).join()} plan={plan} blocks={blocks} context={context} now={now} />
    </div>
  )
}

interface FormProps extends Props {
  pending: readonly PlanBlock[]
  onCancel?: () => void
  children: React.ReactNode
}

function PlanForm({ plan, pending, context, onSaved, onCancel, children }: FormProps) {
  const now = today()
  // A plan that began keeps its start, and with it the limit, unless the person asks for a new one or it is over.
  const [renewed, setRenewed] = useState(plan !== null && now > plan.limitDate)
  const started = plan !== null && plan.startDate <= now && !renewed
  const [start, setStart] = useState(plan && plan.startDate > now ? plan.startDate : now)
  const [settings, setSettings] = useState<PlanSettings>(plan ?? { weekdays: [1, 3, 5], minutesPerDay: 120 })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { weekdays, minutesPerDay } = settings
  const validStart = started || start >= now
  const from = started || !validStart ? now : start
  const limit = started ? plan.limitDate : limitOf(from)
  const days = schedule(pending, settings, from, limit)
  const longest = shortestDay(pending)
  const times = [...new Set([...TIME_OPTIONS.filter((m) => m >= longest), Math.max(minutesPerDay, longest)])].sort((a, b) => a - b)
  const options = days || !validStart ? [] : suggest(pending, settings, from, limit)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (!days || !validStart || saving) return
    setSaving(true)
    setError(null)
    try {
      const body = { startDate: started ? plan.startDate : start, from, weekdays: [...weekdays].sort(), minutesPerDay }
      onSaved(await request<Plan>(`/api/campus/courses/${encodeURIComponent(context.courseId)}/plan`, { method: 'PUT', body }))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el plan.')
      setSaving(false)
    }
  }

  return (
    <form className={`card ${form.form}`} onSubmit={save}>
      <div>{children}</div>
      {!started && (
        <div className="field">
          <label htmlFor="plan-inicio">Empiezo el</label>
          <input id="plan-inicio" type="date" required min={now} value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
      )}
      <fieldset className={form.days}>
        <legend>Días de estudio</legend>
        {WEEKDAYS.map((name, i) => (
          <label key={name}>
            <input
              type="checkbox"
              className={styles.tick}
              checked={weekdays.includes(i + 1)}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  weekdays: e.target.checked ? [...weekdays, i + 1].sort() : weekdays.filter((d) => d !== i + 1),
                })
              }
            />
            {capitalize(name)}
          </label>
        ))}
      </fieldset>
      <div className="field">
        <label htmlFor="plan-tiempo">Tiempo por día</label>
        <select
          id="plan-tiempo"
          value={Math.max(minutesPerDay, longest)}
          onChange={(e) => setSettings({ ...settings, minutesPerDay: Number(e.target.value) })}
        >
          {times.map((m) => (
            <option key={m} value={m}>
              {minutesText(m)}
            </option>
          ))}
        </select>
      </div>
      <div role="status" className={form.result}>
        {!validStart ? (
          <p className="notice notice-bad">Elige una fecha de inicio desde hoy en adelante.</p>
        ) : weekdays.length === 0 ? (
          <p className="notice notice-bad">Elige al menos un día de estudio.</p>
        ) : days ? (
          <p>
            <strong>Terminas el {formatLongDay(days.at(-1)?.date ?? from)}</strong>, con {days.length}{' '}
            {days.length === 1 ? 'día' : 'días'} de estudio. Las pausas van aparte de ese tiempo.
          </p>
        ) : (
          <div className="notice notice-bad">
            <p>
              Con ese tiempo no alcanzas a terminar antes del {formatDate(limit)}, el tope de {PLAN_MONTHS} meses de este plan.
              {options.length === 0 && ' Suma días y tiempo a la vez.'}
            </p>
            {(options.length > 0 || started) && (
              <div className="row">
                {options.map((o) => (
                  <button key={o.minutesPerDay} type="button" className="btn" onClick={() => setSettings(o)}>
                    {o.minutesPerDay === minutesPerDay
                      ? `Sumar ${daysText(o.weekdays.filter((d) => !weekdays.includes(d)))}`
                      : `Estudiar ${minutesText(o.minutesPerDay)} por día`}
                  </button>
                ))}
                {started && (
                  <button type="button" className="btn" onClick={() => setRenewed(true)}>
                    Empezar un plan nuevo desde hoy
                  </button>
                )}
              </div>
            )}
          </div>
        )}
        {days && pending.some((b) => b.minutes > minutesPerDay) && (
          <p className="muted">La evaluación final se hace de una vez: ese día reserva {minutesText(Math.max(...pending.map((b) => b.minutes)))}.</p>
        )}
      </div>
      {error && (
        <p role="alert" className="notice notice-bad">
          {error}
        </p>
      )}
      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={!days || !validStart || saving}>
          {saving ? 'Guardando…' : 'Guardar mi plan'}
        </button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  )
}

const mondayOf = (date: string) => addDays(date, 1 - weekdayOf(date))

function Agenda({ plan, blocks, context, now }: { plan: Plan; blocks: readonly PlanBlock[]; context: BlockContext; now: string }) {
  const byId = new Map(blocks.map((b) => [b.blockId, b]))
  const days = plan.days
    .map((d) => ({ date: d.date, blocks: d.blockIds.flatMap((id) => byId.get(id) ?? []) }))
    .filter((d) => d.blocks.length > 0)
  const mondays = [...new Set(days.map((d) => mondayOf(d.date)))]
  const weeks = mondays.map((monday) => ({ monday, days: days.filter((d) => mondayOf(d.date) === monday) }))
  // Fixed on arrival: this week, or the next one with something to do.
  const [openWeek] = useState(
    () => weeks.find((w) => addDays(w.monday, 6) >= now && w.days.some((d) => !tally(d.blocks, context).finished))?.monday,
  )
  return (
    <div className={styles.index}>
      {weeks.map((w, i) => {
        const all = w.days.flatMap((d) => d.blocks)
        return (
          <Group
            key={w.monday}
            title={`Semana ${i + 1}: ${formatShortDay(w.monday)} al ${formatShortDay(addDays(w.monday, 6))}`}
            unit="bloques"
            {...tally(all, context)}
            minutes={minutesOf(all)}
            open={w.monday === openWeek}
          >
            {w.days.map((d) => {
              const { completed, total, finished } = tally(d.blocks, context)
              return (
                <li key={d.date} className={styles.session}>
                  <h3>
                    <time dateTime={d.date}>{capitalize(formatLongDay(d.date))}</time>
                    {d.date === now && ' (hoy)'}
                    {d.date < now && !finished && ' (atrasado)'}
                  </h3>
                  <p className={styles.meta}>
                    {completed} de {total} · {timeText(d.blocks)}
                  </p>
                  <ul className={styles.items}>
                    <BlockItems blocks={d.blocks} context={context} />
                  </ul>
                </li>
              )
            })}
          </Group>
        )
      })}
    </div>
  )
}
