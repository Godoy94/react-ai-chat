import { useEffect, useRef } from 'react'
import { PRESETS, getPreset } from '../services/presets'
import type { Conversation } from '../types'
import { Composer } from './Composer'
import { Message } from './Message'

const SUGGESTIONS = [
  'Como funciona o useEffect no React?',
  'Explique generics em TypeScript',
  'Como escrever um bom prompt?',
  'Mostre um exemplo de async/await',
]

interface Props {
  conversation: Conversation | null
  presetId: string
  isStreaming: boolean
  streamingConversationId: string | null
  onPresetChange: (presetId: string) => void
  onSend: (text: string) => void
  onStop: () => void
}

export function ChatView({ conversation, presetId, isStreaming, streamingConversationId, onPresetChange, onSend, onStop }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const messages = conversation?.messages ?? []
  const last = messages[messages.length - 1]

  useEffect(() => {
    const el = scroller.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [messages.length, last?.content])

  useEffect(() => {
    stick.current = true
  }, [conversation?.id])

  const onScroll = () => {
    const el = scroller.current
    if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
  }

  const preset = getPreset(presetId)

  return (
    <section className="chat" aria-label="Conversa">
      <div className="preset-bar">
        <label htmlFor="preset">Modo</label>
        <select id="preset" value={presetId} onChange={(e) => onPresetChange(e.target.value)}>
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <span className="preset-desc">{preset.description}</span>
      </div>

      <div className="messages" ref={scroller} onScroll={onScroll} role="log" aria-live="polite" aria-label="Mensagens">
        {messages.length === 0 ? (
          <div className="welcome">
            <div className="welcome-logo" aria-hidden="true">✦</div>
            <h2>Como posso ajudar hoje?</h2>
            <p>Converse com o modo <strong>{preset.name}</strong>. Escolha uma sugestão ou escreva sua pergunta.</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" className="suggestion" onClick={() => onSend(s)} disabled={isStreaming}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="thread">
            {messages.map((m) => (
              <Message key={m.id} message={m} streaming={isStreaming && streamingConversationId === conversation?.id && m === last && m.role === 'assistant'} />
            ))}
          </div>
        )}
      </div>

      <Composer isStreaming={isStreaming} onSend={onSend} onStop={onStop} focusKey={conversation?.id ?? null} />
    </section>
  )
}
