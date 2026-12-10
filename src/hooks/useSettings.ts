import { useCallback, useState } from 'react'
import { DEFAULT_SETTINGS } from '../services/providers'
import { loadJSON, saveJSON } from '../services/storage'
import type { Settings } from '../types'

/** A chave de API fica somente no localStorage do navegador. */
export const SETTINGS_KEY = 'chat-settings'

const isSettings = (v: unknown): v is Settings =>
  !!v &&
  typeof v === 'object' &&
  ['mock', 'openai'].includes((v as Settings).provider) &&
  typeof (v as Settings).baseUrl === 'string' &&
  typeof (v as Settings).model === 'string' &&
  typeof (v as Settings).apiKey === 'string'

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(() => loadJSON(SETTINGS_KEY, DEFAULT_SETTINGS, isSettings))
  const save = useCallback((next: Settings) => {
    setSettings(next)
    saveJSON(SETTINGS_KEY, next)
  }, [])
  return { settings, save }
}
