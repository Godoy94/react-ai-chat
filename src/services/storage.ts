export function loadJSON<T>(key: string, fallback: T, validate: (v: unknown) => v is T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw)
      if (validate(parsed)) return parsed
    }
  } catch {
    /* dados corrompidos: usa o valor padrão */
  }
  return fallback
}

export function saveJSON(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* armazenamento indisponível ou cheio */
  }
}
