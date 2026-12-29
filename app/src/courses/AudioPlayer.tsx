import { useContext, useEffect, useRef, useState } from 'react'
import { audioLength, LessonAudios } from './audio'
import styles from './AudioPlayer.module.css'
import { requestBlob } from './http'

type State = 'idle' | 'loading' | 'failed' | { url: string }

/**
 * The narration that starts at a heading of the class, if there is one. The API asks for the session, which `<audio>`
 * cannot send, so the file is fetched first, and only when the person wants to listen.
 */
export default function AudioPlayer({ section }: { section: string }) {
  const audios = useContext(LessonAudios)
  const item = audios?.items.find((a) => a.section === section)
  const [state, setState] = useState<State>('idle')
  const player = useRef<HTMLAudioElement>(null)
  const mounted = useRef(true)
  const url = typeof state === 'object' ? state.url : null

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    if (!url) return
    player.current?.focus()
    // A browser that blocks it leaves the controls ready to press.
    player.current?.play()?.catch(() => {})
    return () => URL.revokeObjectURL(url)
  }, [url])

  if (!audios || !item) return null

  const load = async () => {
    setState('loading')
    try {
      const blob = await requestBlob(`${audios.folder}/${encodeURIComponent(item.audioId)}`)
      if (mounted.current) setState({ url: URL.createObjectURL(new Blob([blob], { type: 'audio/mpeg' })) })
    } catch {
      if (mounted.current) setState('failed')
    }
  }

  return (
    <div className={styles.player} role="group" aria-label={`Audio: ${item.title}`}>
      <p className={styles.title}>
        {item.title} <span className="muted">({audioLength(item.seconds)}, voz generada con IA)</span>
      </p>
      {url ? (
        <audio ref={player} src={url} controls onPlay={pauseOthers} aria-label={item.title} />
      ) : (
        <button type="button" className="btn" disabled={state === 'loading'} onClick={load}>
          {state === 'loading' ? 'Cargando el audio…' : state === 'failed' ? 'Reintentar' : 'Escuchar'}
        </button>
      )}
      {state === 'failed' && <p role="alert">No se pudo cargar el audio. Puedes seguir leyendo la clase.</p>}
    </div>
  )
}

function pauseOthers(event: { currentTarget: HTMLAudioElement }) {
  for (const other of document.querySelectorAll('audio')) if (other !== event.currentTarget) other.pause()
}
