import { createContext, useContext } from 'react'
import type { Settings } from '../types/progress'

export type ThemeSetting = Settings['theme']

export interface ThemeValue {
  setting: ThemeSetting
  /** The theme in effect (system resolved to light or dark). */
  resolved: 'light' | 'dark'
  setSetting: (theme: ThemeSetting) => void
}

export const ThemeContext = createContext<ThemeValue | null>(null)

export function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false
}

export function resolveTheme(setting: ThemeSetting): 'light' | 'dark' {
  return setting === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : setting
}

/** Writes the theme to <html data-theme>. "system" removes the attribute so the media query applies. */
export function applyTheme(setting: ThemeSetting): void {
  const root = document.documentElement
  if (setting === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', setting)
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme requiere ThemeProvider')
  return value
}
