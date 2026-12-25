import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Connect, Plugin } from 'vite'

const COURSE_LOGO = /^\/logos-locales\/([a-z]+-\d+)\.png$/

/**
 * Serves the official course logos of app/logos-locales/ (ignored by Git) in the local servers only, so that they can be
 * seen in place before their licences are settled. The build never reads that folder: the published site has no logos.
 */
export function localLogos(folder = resolve(import.meta.dirname, 'logos-locales')): Plugin {
  const serve: Connect.NextHandleFunction = (req, res, next) => {
    const path = (req.url ?? '').split('?')[0]
    if (!path.startsWith('/logos-locales/')) return next()
    const name = COURSE_LOGO.exec(path)?.[1]
    const file = name && resolve(folder, `${name}.png`)
    if (!file || !existsSync(file)) {
      // Not an error: without the file, the page keeps the emblem of the site.
      res.statusCode = 204
      res.end()
      return
    }
    readFile(file).then((image) => {
      res.setHeader('Content-Type', 'image/png')
      res.setHeader('Cache-Control', 'no-store')
      res.end(image)
    }, next)
  }
  return {
    name: 'local-logos',
    configureServer: (server) => void server.middlewares.use(serve),
    configurePreviewServer: (server) => void server.middlewares.use(serve),
  }
}
