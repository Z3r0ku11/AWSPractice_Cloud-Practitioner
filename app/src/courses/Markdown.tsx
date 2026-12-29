import ReactMarkdown, { type Components, type ExtraProps } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import AudioPlayer from './AudioPlayer'
import styles from './courses.module.css'
import Figure from './Figure'

type HastNode = NonNullable<ExtraProps['node']>

/**
 * "> **En el PMBOK 8**" on its own line, then a list: where the official guide of the exam covers the topic. Returns
 * that label, or null for any other quote.
 */
function referenceLabel(quote: HastNode | undefined): string | null {
  const [first, second] = (quote?.children ?? []).filter((c) => c.type === 'element')
  if (first?.tagName !== 'p' || second?.tagName !== 'ul' || first.children.length !== 1) return null
  const strong = first.children[0]
  const text = strong.type === 'element' && strong.tagName === 'strong' ? strong.children[0] : undefined
  return text?.type === 'text' && /^En (el|la) /.test(text.value) ? text.value : null
}

/** The words of a heading, without its bold or italics. */
const textOf = (node: HastNode['children'][number]): string =>
  node.type === 'text' ? node.value : node.type === 'element' ? node.children.map(textOf).join('') : ''

// The page already has its h1, so lesson headings move one level down. Raw HTML in the source is not rendered.
const components: Components = {
  h1: ({ children }) => <h2>{children}</h2>,
  h2: ({ children }) => <h2>{children}</h2>,
  h3: ({ node, children }) => (
    <>
      <h3>{children}</h3>
      {node && <AudioPlayer section={textOf(node)} />}
    </>
  ),
  table: ({ children }) => (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabla de la clase">
      <table>{children}</table>
    </div>
  ),
  blockquote: ({ node, children }) => {
    const label = referenceLabel(node)
    return label ? (
      <aside className={styles.reference} aria-label={label}>
        {children}
      </aside>
    ) : (
      <blockquote>{children}</blockquote>
    )
  },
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
