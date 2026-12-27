import { useContext, useEffect, useState } from 'react'
import styles from './courses.module.css'
import { figureFile, FigureFolder } from './figures'
import FigureZoom from './FigureZoom'
import { requestBlob } from './http'

type State = { path: string; url: string | null }

/**
 * A figure of a lesson. The API asks for the session, which an `<img>` cannot send, so the file is fetched first. As an
 * image, an SVG cannot run scripts.
 */
export default function Figure({ src, alt = '' }: { src?: string; alt?: string }) {
  const folder = useContext(FigureFolder)
  const file = figureFile(src)
  const path = folder && file ? `${folder}/${file.name}` : null
  const type = file?.type
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<State | null>(null)

  useEffect(() => {
    if (!path) return
    let active = true
    let url: string | null = null
    requestBlob(path).then(
      (blob) => {
        if (!active) return
        url = URL.createObjectURL(new Blob([blob], { type }))
        setState({ path, url })
      },
      () => active && setState({ path, url: null }),
    )
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [path, type, attempt])

  // The caption stays below, and the text can be read without the drawing.
  if (!path) return null
  if (state?.path !== path) return <span className={styles.figureWait}>Cargando la figura…</span>
  if (!state.url) {
    return (
      <span className={styles.figureWait} role="alert">
        No se pudo cargar la figura.{' '}
        <button
          type="button"
          className="btn"
          onClick={() => {
            setState(null)
            setAttempt((n) => n + 1)
          }}
        >
          Reintentar
        </button>
      </span>
    )
  }
  return (
    <>
      <span className={styles.figure} tabIndex={0} role="group" aria-label="Figura de la clase">
        <img src={state.url} alt={alt} />
      </span>
      <FigureZoom url={state.url} alt={alt} />
    </>
  )
}
