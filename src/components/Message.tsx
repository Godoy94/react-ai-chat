import type { ChatMessage } from '../types'
import { CopyButton } from './CopyButton'
import { Markdown } from './Markdown'

interface Props {
  message: ChatMessage
  streaming: boolean
}

export function Message({ message, streaming }: Props) {
  if (message.role === 'user') {
    return (
      <article className="message user" aria-label="Você">
        <div className="bubble">{message.content}</div>
      </article>
    )
  }
  const waiting = streaming && !message.content
  return (
    <article className="message assistant" aria-label="Assistente" aria-busy={streaming}>
      <div className="avatar" aria-hidden="true">✦</div>
      <div className="assistant-body">
        {waiting && (
          <div className="typing" role="status" aria-label="Gerando resposta">
            <span /><span /><span />
          </div>
        )}
        {message.content && <Markdown>{message.content}</Markdown>}
        {streaming && message.content && <span className="cursor" aria-hidden="true" />}
        {!streaming && !message.content && !message.error && (
          <p className="muted">Geração interrompida.</p>
        )}
        {message.error && (
          <p className="error-box" role="alert">⚠️ {message.error}</p>
        )}
        {!streaming && message.content && (
          <div className="message-actions">
            <CopyButton getText={() => message.content} label="Copiar resposta" />
          </div>
        )}
      </div>
    </article>
  )
}
