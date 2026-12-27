import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import styles from './FigureZoom.module.css'

/** Width of the figure in rem. The first one already lets a phone read the small labels. */
const SIZES = [48, 72, 100, 140]

/** Opens a figure on the whole screen, to move around it and make it larger. */
export default function FigureZoom({ url, alt }: { url: string; alt: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [size, setSize] = useState(0)
  return (
    <>
      <button type="button" className={`btn ${styles.open}`} onClick={() => dialog.current?.showModal()}>
        Ampliar figura<span className="visually-hidden">: {alt}</span>
      </button>
      {/* Out of the paragraph where the lesson places the figure. */}
      {createPortal(
        <dialog ref={dialog} className={styles.dialog} aria-label={alt || 'Figura de la clase'}>
          <div className={styles.bar}>
            <button type="button" className="btn" disabled={size === 0} onClick={() => setSize(size - 1)}>
              Alejar
            </button>
            <button type="button" className="btn" disabled={size === SIZES.length - 1} onClick={() => setSize(size + 1)}>
              Acercar
            </button>
            <button type="button" className="btn btn-primary" onClick={() => dialog.current?.close()}>
              Cerrar
            </button>
          </div>
          <div className={styles.view} tabIndex={0} role="group" aria-label="Figura ampliada">
            <img src={url} alt={alt} style={{ width: `${SIZES[size]}rem` }} />
          </div>
        </dialog>,
        document.body,
      )}
    </>
  )
}
