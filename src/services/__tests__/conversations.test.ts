import { describe, expect, it } from 'vitest'
import {
  NEW_TITLE,
  conversationReducer,
  isConversationState,
  makeTitle,
  type ConversationState,
} from '../conversations'
import type { ChatMessage } from '../../types'

const empty: ConversationState = { conversations: [], activeId: null }
const msg = (over: Partial<ChatMessage>): ChatMessage => ({ id: 'm', role: 'user', content: 'oi', createdAt: 1, ...over })

describe('conversationReducer', () => {
  it('cria e seleciona uma conversa nova no topo', () => {
    let s = conversationReducer(empty, { type: 'create', id: 'a', now: 1 })
    s = conversationReducer(s, { type: 'create', id: 'b', now: 2, presetId: 'revisor-codigo' })
    expect(s.conversations.map((c) => c.id)).toEqual(['b', 'a'])
    expect(s.activeId).toBe('b')
    expect(s.conversations[0]).toMatchObject({ title: NEW_TITLE, presetId: 'revisor-codigo' })
  })

  it('renomeia e ignora títulos vazios', () => {
    let s = conversationReducer(empty, { type: 'create', id: 'a' })
    s = conversationReducer(s, { type: 'rename', id: 'a', title: '  Meu chat  ' })
    expect(s.conversations[0].title).toBe('Meu chat')
    s = conversationReducer(s, { type: 'rename', id: 'a', title: '   ' })
    expect(s.conversations[0].title).toBe('Meu chat')
  })

  it('remove e seleciona a conversa mais recente restante', () => {
    let s = conversationReducer(empty, { type: 'create', id: 'a', now: 1 })
    s = conversationReducer(s, { type: 'create', id: 'b', now: 2 })
    s = conversationReducer(s, { type: 'remove', id: 'b' })
    expect(s.activeId).toBe('a')
    s = conversationReducer(s, { type: 'remove', id: 'a' })
    expect(s).toEqual(empty)
  })

  it('mantém a seleção ao remover outra conversa', () => {
    let s = conversationReducer(empty, { type: 'create', id: 'a' })
    s = conversationReducer(s, { type: 'create', id: 'b' })
    s = conversationReducer(s, { type: 'remove', id: 'a' })
    expect(s.activeId).toBe('b')
  })

  it('gera o título a partir da primeira mensagem', () => {
    let s = conversationReducer(empty, { type: 'create', id: 'a' })
    s = conversationReducer(s, { type: 'addMessages', id: 'a', messages: [msg({ content: 'Como funciona o useEffect?' })] })
    expect(s.conversations[0].title).toBe('Como funciona o useEffect?')
    s = conversationReducer(s, { type: 'addMessages', id: 'a', messages: [msg({ id: 'n', content: 'outra' })] })
    expect(s.conversations[0].title).toBe('Como funciona o useEffect?')
  })

  it('acrescenta texto em streaming e registra erros', () => {
    let s = conversationReducer(empty, { type: 'create', id: 'a' })
    s = conversationReducer(s, { type: 'addMessages', id: 'a', messages: [msg({ id: 'r', role: 'assistant', content: '' })] })
    s = conversationReducer(s, { type: 'append', id: 'a', messageId: 'r', text: 'Olá' })
    s = conversationReducer(s, { type: 'append', id: 'a', messageId: 'r', text: ' mundo' })
    expect(s.conversations[0].messages[0].content).toBe('Olá mundo')
    s = conversationReducer(s, { type: 'fail', id: 'a', messageId: 'r', error: 'falhou' })
    expect(s.conversations[0].messages[0].error).toBe('falhou')
  })

  it('altera o preset', () => {
    let s = conversationReducer(empty, { type: 'create', id: 'a' })
    s = conversationReducer(s, { type: 'setPreset', id: 'a', presetId: 'resumidor' })
    expect(s.conversations[0].presetId).toBe('resumidor')
  })
})

describe('makeTitle', () => {
  it('trunca títulos longos e ignora blocos de código', () => {
    expect(makeTitle('a'.repeat(60))).toBe(`${'a'.repeat(40)}…`)
    expect(makeTitle('```js\nx\n``` revise isso')).toBe('revise isso')
    expect(makeTitle('   ')).toBe(NEW_TITLE)
  })
})

describe('isConversationState', () => {
  it('valida o formato salvo', () => {
    expect(isConversationState(empty)).toBe(true)
    expect(isConversationState({ conversations: [{ id: 1 }], activeId: null })).toBe(false)
    expect(isConversationState(null)).toBe(false)
  })
})
