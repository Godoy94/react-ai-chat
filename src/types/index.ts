export type Role = 'user' | 'assistant'

export interface ChatMessage {
  id: string
  role: Role
  content: string
  createdAt: number
  /** Mensagem de erro caso a geração tenha falhado. */
  error?: string
}

export interface Conversation {
  id: string
  title: string
  presetId: string
  messages: ChatMessage[]
  createdAt: number
  updatedAt: number
}

export type ProviderKind = 'mock' | 'openai'

export interface Settings {
  provider: ProviderKind
  baseUrl: string
  model: string
  apiKey: string
}

export interface Preset {
  id: string
  name: string
  description: string
  prompt: string
}

export type Theme = 'light' | 'dark'

/** Mensagem no formato enviado aos provedores. */
export interface WireMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}
