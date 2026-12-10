import { LANGUAGES, LANGUAGE_LABEL, type Language } from '../services/localeService'
import { setLanguage } from '../state/language'
import type { LocaleState } from '../hooks/useLocalizedBank'
import { FEATURE_LANGUAGE_SELECTOR } from '../lib/features'

/**
 * Shared language selector. Hidden (renders nothing) while FEATURE_LANGUAGE_SELECTOR is false (Spanish-first).
 * The stored cph:v1:global:language value is left untouched.
 */
export default function LanguageSelector({ locale }: { locale: LocaleState }) {
  if (!FEATURE_LANGUAGE_SELECTOR) return null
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
