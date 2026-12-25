import { useTheme, type ThemeSetting } from '../state/theme'

const OPTIONS: { value: ThemeSetting; label: string }[] = [
  { value: 'system', label: 'Según el sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
]

export default function Configuracion() {
  const { setting, setSetting } = useTheme()
  return (
    <div className="stack narrow">
      <h1>Configuración</h1>
      <fieldset className="card field">
        <legend>Tema</legend>
        {OPTIONS.map((o) => (
          <label key={o.value}>
            <input
              type="radio"
              name="theme"
              checked={setting === o.value}
              onChange={() => setSetting(o.value)}
            />{' '}
            {o.label}
          </label>
        ))}
      </fieldset>
    </div>
  )
}
