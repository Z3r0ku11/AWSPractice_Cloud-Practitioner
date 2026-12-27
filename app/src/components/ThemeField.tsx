import { useTheme, type ThemeSetting } from '../state/theme'

const OPTIONS: { value: ThemeSetting; label: string }[] = [
  { value: 'system', label: 'Según el sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
]

/** Choice of light or dark. */
export default function ThemeField() {
  const { setting, setSetting } = useTheme()
  return (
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
  )
}
