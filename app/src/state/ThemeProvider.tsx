import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadSettings, saveSettings } from '../services/storage'
import { applyTheme, resolveTheme, ThemeContext, type ThemeSetting, type ThemeValue } from './theme'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [setting, setSettingState] = useState<ThemeSetting>(() => loadSettings().theme)

  useEffect(() => {
    applyTheme(setting)
  }, [setting])

  const setSetting = useCallback((theme: ThemeSetting) => {
    saveSettings({ theme })
    setSettingState(theme)
  }, [])

  const value = useMemo<ThemeValue>(
    () => ({ setting, resolved: resolveTheme(setting), setSetting }),
    [setting, setSetting],
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
