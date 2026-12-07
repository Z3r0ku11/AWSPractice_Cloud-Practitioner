import { LANGUAGES, LANGUAGE_LABEL, type Language } from '../services/localeService'
import { setLanguage } from '../state/language'
import type { LocaleState } from '../hooks/useLocalizedBank'

/** Shared language selector. es-419 stays disabled until the certification's catalog is complete. */
export default function LanguageSelector({ locale }: { locale: LocaleState }) {
  return (
    <div className="row">
      <label htmlFor="content-language">Idioma del contenido</label>
      <select
        id="content-language"
        value={locale.effective}
        onChange={(e) => setLanguage(e.target.value as Language)}
      >
        {LANGUAGES.map((l) => (
          <option key={l} value={l} disabled={l === 'es-419' && !locale.available}>
            {LANGUAGE_LABEL[l]}
            {l === 'es-419' && !locale.available ? ' (próximamente)' : ''}
          </option>
        ))}
      </select>
    </div>
  )
}
