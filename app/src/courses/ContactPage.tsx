import { useState, type FormEvent } from 'react'
import { certifications } from '../certifications'
import { coursesConfig } from './config'
import styles from './ContactPage.module.css'
import { request } from './http'
import { outlines } from './outlines'

const TOPICS = [
  ...outlines.map((o) => ({ value: o.courseId, label: `Curso ${o.exam}` })),
  ...certifications.map((c) => ({ value: c.id, label: `Pruebas de práctica ${c.code}` })),
  { value: 'otro', label: 'Otro tema' },
]

/** The message goes to the API, which knows the recipient. The address is never in the site. */
export default function ContactPage() {
  const [state, setState] = useState<'editing' | 'sending' | 'sent'>('editing')
  const [error, setError] = useState<string | null>(null)

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const text = (name: string) => String(form.get(name) ?? '').trim()
    if (text('message').length < 10) {
      setError('Cuéntanos un poco más: el mensaje necesita al menos 10 caracteres.')
      return
    }
    setState('sending')
    setError(null)
    try {
      await request('/api/contact', {
        method: 'POST',
        body: {
          name: text('name'),
          email: text('email'),
          topic: text('topic'),
          message: text('message'),
          website: text('website'),
        },
      })
      setState('sent')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el mensaje.')
      setState('editing')
    }
  }

  if (state === 'sent') {
    return (
      <div className="stack narrow">
        <h1>Contacto</h1>
        <div role="status" className="notice notice-ok">
          Recibimos tu mensaje. Te responderemos al correo que nos dejaste.
        </div>
        <button type="button" className="btn" onClick={() => setState('editing')}>
          Enviar otro mensaje
        </button>
      </div>
    )
  }
  return (
    <div className="stack narrow">
      <h1>Contacto</h1>
      <p className="lead">¿Dudas sobre un curso, las pruebas o tu inscripción? Escríbenos.</p>
      {coursesConfig.apiUrl ? (
        <form className="card" onSubmit={send}>
          <div className="field">
            <label htmlFor="name">Nombre</label>
            <input id="name" name="name" type="text" autoComplete="name" maxLength={100} required />
          </div>
          <div className="field">
            <label htmlFor="email">Tu correo electrónico</label>
            <input id="email" name="email" type="email" autoComplete="email" maxLength={200} required />
          </div>
          <div className="field">
            <label htmlFor="topic">Tema</label>
            <select id="topic" name="topic" defaultValue="otro">
              {TOPICS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="message">Mensaje</label>
            <textarea id="message" name="message" rows={6} maxLength={3000} required />
          </div>
          {/* Trap for robots: people do not see it. */}
          <div className={styles.trap} aria-hidden="true">
            <label htmlFor="website">No completes este campo</label>
            <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          {error && (
            <p role="alert" className="notice notice-bad">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-primary" disabled={state === 'sending'}>
            {state === 'sending' ? 'Enviando…' : 'Enviar mensaje'}
          </button>
          <p className={`muted ${styles.privacy}`}>Usamos tus datos solo para responder este mensaje.</p>
        </form>
      ) : (
        <p className="notice">El formulario aún no está disponible.</p>
      )}
    </div>
  )
}
