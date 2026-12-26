import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import styles from './courses.module.css'
import Figure from './Figure'

// The page already has its h1, so lesson headings move one level down. Raw HTML in the source is not rendered.
const components: Components = {
  h1: ({ children }) => <h2>{children}</h2>,
  h2: ({ children }) => <h2>{children}</h2>,
  h3: ({ children }) => <h3>{children}</h3>,
  table: ({ children }) => (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabla de la clase">
      <table>{children}</table>
    </div>
  ),
  img: ({ src, alt }) => <Figure src={typeof src === 'string' ? src : undefined} alt={alt} />,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="visually-hidden"> (se abre en otra pestaña)</span>
    </a>
  ),
}

export default function Markdown({ text }: { text: string }) {
  return (
    <div className={styles.prose}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  )
}
