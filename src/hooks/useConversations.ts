import { useEffect, useMemo, useReducer } from 'react'
import { conversationReducer, isConversationState, type ConversationState } from '../services/conversations'
import { loadJSON, saveJSON } from '../services/storage'

export const CONVERSATIONS_KEY = 'chat-conversations'
const EMPTY: ConversationState = { conversations: [], activeId: null }

export function useConversations() {
  const [state, dispatch] = useReducer(conversationReducer, undefined, () =>
    loadJSON(CONVERSATIONS_KEY, EMPTY, isConversationState),
  )

  useEffect(() => saveJSON(CONVERSATIONS_KEY, state), [state])

  const active = useMemo(
    () => state.conversations.find((c) => c.id === state.activeId) ?? null,
    [state],
  )
  const sorted = useMemo(
    () => [...state.conversations].sort((a, b) => b.updatedAt - a.updatedAt),
    [state.conversations],
  )
  return { conversations: sorted, active, dispatch }
}
