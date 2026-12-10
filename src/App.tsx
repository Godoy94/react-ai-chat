import { useCallback, useState } from 'react'
import { ChatView } from './components/ChatView'
import { ConfirmDialog } from './components/ConfirmDialog'
import { SettingsModal } from './components/SettingsModal'
import { Sidebar } from './components/Sidebar'
import { useChat } from './hooks/useChat'
import { useConversations } from './hooks/useConversations'
import { useSettings } from './hooks/useSettings'
import { useTheme } from './hooks/useTheme'
import { DEFAULT_PRESET_ID } from './services/presets'
import { newId } from './utils/id'
import type { Conversation } from './types'

export default function App() {
  const { theme, toggle } = useTheme()
  const { conversations, active, dispatch } = useConversations()
  const { settings, save } = useSettings()
  const { send, stop, isStreaming, streamingId } = useChat(dispatch, settings)

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [toDelete, setToDelete] = useState<Conversation | null>(null)
  const [draftPreset, setDraftPreset] = useState(DEFAULT_PRESET_ID)

  const presetId = active?.presetId ?? draftPreset

  const create = useCallback(() => {
    if (isStreaming) stop()
    dispatch({ type: 'create', presetId })
    setSidebarOpen(false)
  }, [dispatch, isStreaming, presetId, stop])

  const handleSend = (text: string) => {
    if (active) return void send(active, text)
    const id = newId()
    dispatch({ type: 'create', id, presetId: draftPreset })
    void send({ id, presetId: draftPreset, messages: [] }, text)
  }

  const handlePreset = (next: string) => {
    if (active) dispatch({ type: 'setPreset', id: active.id, presetId: next })
    else setDraftPreset(next)
  }

  const confirmDelete = () => {
    if (toDelete) {
      if (streamingId === toDelete.id) stop()
      dispatch({ type: 'remove', id: toDelete.id })
    }
    setToDelete(null)
  }
  const closeDelete = useCallback(() => setToDelete(null), [])
  const closeSettings = useCallback(() => setShowSettings(false), [])
  const closeSidebar = useCallback(() => setSidebarOpen(false), [])

  return (
    <div className="app">
      <Sidebar
        conversations={conversations}
        activeId={active?.id ?? null}
        open={sidebarOpen}
        onClose={closeSidebar}
        onCreate={create}
        onSelect={(id) => {
          dispatch({ type: 'select', id })
          setSidebarOpen(false)
        }}
        onRename={(id, title) => dispatch({ type: 'rename', id, title })}
        onDelete={setToDelete}
      />
      <div className="main">
        <header className="topbar">
          <button type="button" className="icon-btn menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Abrir menu de conversas">☰</button>
          <h1 className="topbar-title">{active?.title ?? 'Chat IA'}</h1>
          <span className="provider-pill" title="Provedor ativo">{settings.provider === 'mock' ? 'Mock' : settings.model}</span>
          <button type="button" className="btn btn-ghost" onClick={() => setShowSettings(true)} aria-label="Abrir configurações">
            <span aria-hidden="true">⚙️</span> <span className="hide-sm">Configurações</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={toggle}
            aria-pressed={theme === 'dark'}
            aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
          >
            <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
          </button>
        </header>
        <ChatView
          conversation={active}
          presetId={presetId}
          isStreaming={isStreaming}
          streamingConversationId={streamingId}
          onPresetChange={handlePreset}
          onSend={handleSend}
          onStop={stop}
        />
      </div>

      {showSettings && <SettingsModal settings={settings} onSave={save} onClose={closeSettings} />}
      {toDelete && (
        <ConfirmDialog
          title="Excluir conversa"
          message={`Deseja excluir "${toDelete.title}"? Essa ação não pode ser desfeita.`}
          confirmLabel="Excluir"
          onConfirm={confirmDelete}
          onCancel={closeDelete}
        />
      )}
    </div>
  )
}
