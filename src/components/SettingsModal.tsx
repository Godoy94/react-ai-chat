import { useEffect, useState, type FormEvent } from 'react'
import { DEFAULT_SETTINGS } from '../services/providers'
import type { ProviderKind, Settings } from '../types'

interface Props {
  settings: Settings
  onSave: (settings: Settings) => void
  onClose: () => void
}

export function SettingsModal({ settings, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<Settings>(settings)
  const [error, setError] = useState('')
  const [showKey, setShowKey] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setDraft((d) => ({ ...d, [key]: value }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (draft.provider === 'openai') {
      if (!/^https?:\/\/.+/i.test(draft.baseUrl.trim())) return setError('Informe uma URL base válida (http:// ou https://).')
      if (!draft.model.trim()) return setError('Informe o nome do modelo.')
    }
    onSave({ ...draft, baseUrl: draft.baseUrl.trim(), model: draft.model.trim(), apiKey: draft.apiKey.trim() })
    onClose()
  }

  const isOpenAI = draft.provider === 'openai'

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <h2 id="settings-title">Configurações</h2>
        <form onSubmit={submit} noValidate>
          <fieldset className="provider-choice">
            <legend>Provedor</legend>
            {([
              ['mock', 'Mock (simulado)', 'Sem chave, respostas prontas em streaming.'],
              ['openai', 'OpenAI-compatível', 'OpenAI, OpenRouter, Ollama, LM Studio…'],
            ] as [ProviderKind, string, string][]).map(([value, name, desc]) => (
              <label key={value} className={draft.provider === value ? 'selected' : ''}>
                <input type="radio" name="provider" value={value} checked={draft.provider === value} onChange={() => set('provider', value)} />
                <strong>{name}</strong>
                <small>{desc}</small>
              </label>
            ))}
          </fieldset>

          {isOpenAI && (
            <>
              <label className="field">
                <span>URL base</span>
                <input value={draft.baseUrl} onChange={(e) => set('baseUrl', e.target.value)} placeholder={DEFAULT_SETTINGS.baseUrl} spellCheck={false} />
              </label>
              <label className="field">
                <span>Modelo</span>
                <input value={draft.model} onChange={(e) => set('model', e.target.value)} placeholder="gpt-4o-mini" spellCheck={false} />
              </label>
              <label className="field">
                <span>Chave de API</span>
                <div className="key-row">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={draft.apiKey}
                    onChange={(e) => set('apiKey', e.target.value)}
                    placeholder="sk-…"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <button type="button" className="btn btn-ghost" onClick={() => setShowKey((s) => !s)} aria-pressed={showKey}>
                    {showKey ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              </label>
              <p className="hint">
                🔒 A chave fica salva apenas no <code>localStorage</code> do seu navegador e é enviada somente ao provedor configurado. Servidores locais (Ollama, LM Studio) não exigem chave.
              </p>
            </>
          )}
          {error && <p className="error-box" role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary">Salvar</button>
          </div>
        </form>
      </div>
    </div>
  )
}
