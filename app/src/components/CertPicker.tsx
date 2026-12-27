import type { CertificationConfig } from '../certifications'

interface Props {
  id?: string
  list: readonly CertificationConfig[]
  value: string
  onChange: (id: string) => void
}

export default function CertPicker({ id = 'cert', list, value, onChange }: Props) {
  return (
    <div className="field">
      <label htmlFor={id}>Certificación</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {list.map((c) => (
          <option key={c.id} value={c.id}>
            {c.code}: {c.name}
          </option>
        ))}
      </select>
    </div>
  )
}
