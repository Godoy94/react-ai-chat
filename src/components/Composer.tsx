import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'

interface Props {
  isStreaming: boolean
  onSend: (text: string) => void
  onStop: () => void
  focusKey: string | null
}

export function Composer({ isStreaming, onSend, onStop, focusKey }: Props) {
  const [text, setText] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => ref.current?.focus(), [focusKey])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [text])

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    if (!text.trim() || isStreaming) return
    onSend(text)
    setText('')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  return (
    <form className="composer" onSubmit={submit}>
      <label className="sr-only" htmlFor="prompt">Mensagem</label>
      <textarea
        id="prompt"
        ref={ref}
        rows={1}
        value={text}
        placeholder="Envie uma mensagem… (Enter envia, Shift+Enter quebra linha)"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
      />
      {isStreaming ? (
        <button type="button" className="btn btn-stop" onClick={onStop}>
          ■ Parar
        </button>
      ) : (
        <button type="submit" className="btn btn-primary" disabled={!text.trim()}>
          Enviar
        </button>
      )}
    </form>
  )
}
