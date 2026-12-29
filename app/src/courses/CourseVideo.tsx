import { useState } from 'react'
import { Play } from 'lucide-react'
import { courseVideo, embedUrl } from './freeVideos'
import styles from './CourseVideo.module.css'

// The button that had the focus is gone once the player appears.
const focusPlayer = (player: HTMLIFrameElement | null) => player?.focus()

/** Nothing is asked of YouTube until the person presses play. */
export default function CourseVideo({ courseId, courseTitle }: { courseId: string; courseTitle: string }) {
  const [playing, setPlaying] = useState(false)
  const videoId = courseVideo(courseId)
  if (!videoId) return null
  return (
    <section aria-labelledby="video-gratis">
      <h2 id="video-gratis">Mira la primera clase gratis</h2>
      <div className={`ink ${styles.frame}`}>
        {playing ? (
          <iframe
            ref={focusPlayer}
            src={embedUrl(videoId)}
            title={`Clase 1 de ${courseTitle}`}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button type="button" className={styles.play} onClick={() => setPlaying(true)}>
            <span className={styles.icon} aria-hidden="true">
              <Play />
            </span>
            Ver la clase 1 completa
          </button>
        )}
      </div>
      <p className="muted">El video está en YouTube y se carga al presionar el botón.</p>
    </section>
  )
}
