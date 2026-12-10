import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { Conversation } from '../types'

interface Props {
  conversations: Conversation[]
  activeId: string | null
  open: boolean
  onClose: () => void
  onCreate: () => void
  onSelect: (id: string) => void
  onRename: (id: string, title: string) => void
  onDelete: (conversation: Conversation) => void
}

function RenameInput({ initial, onSave, onCancel }: { initial: string; onSave: (v: string) => void; onCancel: () => void }) {
  const [value, setValue] = useState(initial)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') onSave(value)
    if (e.key === 'Escape') onCancel()
  }
  return (
    <input
      ref={ref}
      className="rename-input"
      aria-label="Novo nome da conversa"
      value={value}
      maxLength={80}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={onKeyDown}
      onBlur={() => onSave(value)}
    />
  )
}

export function Sidebar({ conversations, activeId, open, onClose, onCreate, onSelect, onRename, onDelete }: Props) {
  const [renamingId, setRenamingId] = useState<string | null>(null)

  return (
    <>
      <div className={`scrim ${open ? 'show' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Conversas">
        <div className="sidebar-top">
          <button type="button" className="btn btn-primary new-chat" onClick={onCreate}>
            ＋ Nova conversa
          </button>
          <button type="button" className="icon-btn close-sidebar" onClick={onClose} aria-label="Fechar menu">✕</button>
        </div>
        <nav>
          {conversations.length === 0 ? (
            <p className="muted sidebar-empty">Nenhuma conversa ainda.</p>
          ) : (
            <ul className="conv-list">
              {conversations.map((c) => (
                <li key={c.id} className={c.id === activeId ? 'active' : ''}>
                  {renamingId === c.id ? (
                    <RenameInput
                      initial={c.title}
                      onSave={(v) => {
                        onRename(c.id, v)
                        setRenamingId(null)
                      }}
                      onCancel={() => setRenamingId(null)}
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        className="conv-title"
                        onClick={() => onSelect(c.id)}
                        onDoubleClick={() => setRenamingId(c.id)}
                        aria-current={c.id === activeId ? 'true' : undefined}
                        title={c.title}
                      >
                        {c.title}
                      </button>
                      <span className="conv-actions">
                        <button type="button" className="icon-btn" onClick={() => setRenamingId(c.id)} aria-label={`Renomear ${c.title}`} title="Renomear">✏️</button>
                        <button type="button" className="icon-btn" onClick={() => onDelete(c)} aria-label={`Excluir ${c.title}`} title="Excluir">🗑️</button>
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </nav>
        <p className="sidebar-foot muted">Conversas salvas apenas neste navegador.</p>
      </aside>
    </>
  )
}
