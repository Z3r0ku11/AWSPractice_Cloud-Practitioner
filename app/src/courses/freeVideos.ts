/**
 * Free class on YouTube, shown on the public page of its course. Only free classes: YouTube does not allow charging
 * to watch its embedded player, so the paid ones never go here.
 * The ids are build-time values (`VITE_COURSE_VIDEOS=pmp-201:<id>,capm-101:<id>`), because this repository is public
 * and the link of an unlisted video opens it.
 */
export function parseVideos(raw: string | undefined): ReadonlyMap<string, string> {
  const videos = new Map<string, string>()
  for (const entry of (raw ?? '').split(',')) {
    const match = /^\s*([a-z0-9-]+):([\w-]{11})\s*$/.exec(entry)
    if (match) videos.set(match[1], match[2])
  }
  return videos
}

const videos = parseVideos(import.meta.env.VITE_COURSE_VIDEOS as string | undefined)

export const courseVideo = (courseId: string) => videos.get(courseId)

/** youtube-nocookie.com: the privacy-enhanced player. */
export const embedUrl = (videoId: string) =>
  `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&hl=es&cc_lang_pref=es`
