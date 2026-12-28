import { useState } from 'react'
import { requestBlob } from './http'

/** Saves a file that the API gives only with a session. */
export function useDownload() {
  const [error, setError] = useState<string | null>(null)
  const download = async (path: string, name: string) => {
    setError(null)
    try {
      const url = URL.createObjectURL(await requestBlob(path))
      const a = document.createElement('a')
      a.href = url
      a.download = name
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo descargar el archivo.')
    }
  }
  return { error, download }
}
