import type { ChatMessage, Conversation } from '../types'
import { newId } from '../utils/id'
import { DEFAULT_PRESET_ID } from './presets'

export const NEW_TITLE = 'Nova conversa'

export interface ConversationState {
  conversations: Conversation[]
  activeId: string | null
}

export type Action =
  | { type: 'create'; presetId?: string; id?: string; now?: number }
  | { type: 'select'; id: string }
  | { type: 'rename'; id: string; title: string }
  | { type: 'remove'; id: string }
  | { type: 'setPreset'; id: string; presetId: string }
  | { type: 'addMessages'; id: string; messages: ChatMessage[]; now?: number }
  | { type: 'append'; id: string; messageId: string; text: string }
  | { type: 'fail'; id: string; messageId: string; error: string }
  | { type: 'clear' }

export const makeTitle = (text: string) => {
  const clean = text.replace(/```[\s\S]*?```/g, ' ').replace(/\s+/g, ' ').trim()
  if (!clean) return NEW_TITLE
  return clean.length > 40 ? `${clean.slice(0, 40).trimEnd()}…` : clean
}

const mapConversation = (state: ConversationState, id: string, fn: (c: Conversation) => Conversation) => ({
  ...state,
  conversations: state.conversations.map((c) => (c.id === id ? fn(c) : c)),
})

export function conversationReducer(state: ConversationState, action: Action): ConversationState {
  switch (action.type) {
    case 'create': {
      const now = action.now ?? Date.now()
      const conv: Conversation = {
        id: action.id ?? newId(),
        title: NEW_TITLE,
        presetId: action.presetId ?? DEFAULT_PRESET_ID,
        messages: [],
        createdAt: now,
        updatedAt: now,
      }
      return { conversations: [conv, ...state.conversations], activeId: conv.id }
    }
    case 'select':
      return state.conversations.some((c) => c.id === action.id) ? { ...state, activeId: action.id } : state
    case 'rename': {
      const title = action.title.trim()
      if (!title) return state
      return mapConversation(state, action.id, (c) => ({ ...c, title: title.slice(0, 80) }))
    }
    case 'remove': {
      const conversations = state.conversations.filter((c) => c.id !== action.id)
      const activeId =
        state.activeId === action.id
          ? ([...conversations].sort((a, b) => b.updatedAt - a.updatedAt)[0]?.id ?? null)
          : state.activeId
      return { conversations, activeId }
    }
    case 'setPreset':
      return mapConversation(state, action.id, (c) => ({ ...c, presetId: action.presetId }))
    case 'addMessages':
      return mapConversation(state, action.id, (c) => {
        const firstUser = action.messages.find((m) => m.role === 'user')
        const title = c.title === NEW_TITLE && c.messages.length === 0 && firstUser ? makeTitle(firstUser.content) : c.title
        return { ...c, title, messages: [...c.messages, ...action.messages], updatedAt: action.now ?? Date.now() }
      })
    case 'append':
      return mapConversation(state, action.id, (c) => ({
        ...c,
        messages: c.messages.map((m) => (m.id === action.messageId ? { ...m, content: m.content + action.text } : m)),
      }))
    case 'fail':
      return mapConversation(state, action.id, (c) => ({
        ...c,
        messages: c.messages.map((m) => (m.id === action.messageId ? { ...m, error: action.error } : m)),
      }))
    case 'clear':
      return { conversations: [], activeId: null }
  }
}

export const isConversationState = (v: unknown): v is ConversationState => {
  if (!v || typeof v !== 'object') return false
  const s = v as ConversationState
  return (
    Array.isArray(s.conversations) &&
    s.conversations.every(
      (c) =>
        c &&
        typeof c.id === 'string' &&
        typeof c.title === 'string' &&
        typeof c.presetId === 'string' &&
        Array.isArray(c.messages) &&
        c.messages.every((m) => m && typeof m.id === 'string' && typeof m.content === 'string' && (m.role === 'user' || m.role === 'assistant')),
    ) &&
    (s.activeId === null || typeof s.activeId === 'string')
  )
}
