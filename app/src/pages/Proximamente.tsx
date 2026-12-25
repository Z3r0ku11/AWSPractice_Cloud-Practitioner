interface Props {
  title: string
}

/** Placeholder for features deferred to a later sprint. */
export default function Proximamente({ title }: Props) {
  return (
    <div className="stack narrow">
      <h1>{title}</h1>
      <p className="notice">Próximamente. Esta sección está planificada para un sprint posterior.</p>
    </div>
  )
}
