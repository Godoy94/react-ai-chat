import { useCallback, useEffect, useRef, useState, type Dispatch } from 'react'
import type { Action } from '../services/conversations'
import { getPreset } from '../services/presets'
import { createProvider } from '../services/providers'
import type { ChatMessage, Settings, WireMessage } from '../types'
import { newId } from '../utils/id'

interface Target {
  id: string
  presetId: string
  messages: ChatMessage[]
}

const isAbort = (err: unknown) => err instanceof DOMException && err.name === 'AbortError'

export function useChat(dispatch: Dispatch<Action>, settings: Settings) {
  const [streamingId, setStreamingId] = useState<string | null>(null)
  const controller = useRef<AbortController | null>(null)

  const stop = useCallback(() => controller.current?.abort(), [])
  useEffect(() => () => controller.current?.abort(), [])

  const send = useCallback(
    async (target: Target, text: string) => {
      const content = text.trim()
      if (!content || controller.current) return
      const now = Date.now()
      const userMessage: ChatMessage = { id: newId(), role: 'user', content, createdAt: now }
      const assistantMessage: ChatMessage = { id: newId(), role: 'assistant', content: '', createdAt: now }
      dispatch({ type: 'addMessages', id: target.id, messages: [userMessage, assistantMessage], now })

      const wire: WireMessage[] = [
        { role: 'system', content: getPreset(target.presetId).prompt },
        ...[...target.messages, userMessage]
          .filter((m) => !m.error && m.content)
          .map((m) => ({ role: m.role, content: m.content })),
      ]

      const ctrl = new AbortController()
      controller.current = ctrl
      setStreamingId(target.id)
      try {
        for await (const chunk of createProvider(settings).stream({ messages: wire, signal: ctrl.signal })) {
          dispatch({ type: 'append', id: target.id, messageId: assistantMessage.id, text: chunk })
        }
      } catch (err) {
        if (!isAbort(err)) {
          dispatch({
            type: 'fail',
            id: target.id,
            messageId: assistantMessage.id,
            error: err instanceof Error ? err.message : 'Erro desconhecido ao gerar a resposta.',
          })
        }
      } finally {
        controller.current = null
        setStreamingId(null)
      }
    },
    [dispatch, settings],
  )

  return { send, stop, streamingId, isStreaming: streamingId !== null }
}
