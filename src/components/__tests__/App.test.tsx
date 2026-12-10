import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App'
import { CONVERSATIONS_KEY } from '../../hooks/useConversations'
import { SETTINGS_KEY } from '../../hooks/useSettings'
import * as providers from '../../services/providers'
import type { ChatProvider, StreamRequest } from '../../services/providers'
import type { Conversation } from '../../types'

const fastMock = () => new providers.MockProvider(0)

/** Provedor que emite pedaços sob controle do teste. */
const controllable = () => {
  const queue: string[] = []
  let wake: (() => void) | null = null
  let done = false
  const push = (t: string) => {
    queue.push(t)
    wake?.()
  }
  const finish = () => {
    done = true
    wake?.()
  }
  const provider: ChatProvider = {
    name: 'controlável',
    async *stream({ signal }: StreamRequest) {
      for (;;) {
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
        if (queue.length) yield queue.shift()!
        else if (done) return
        else
          await new Promise<void>((resolve) => {
            wake = resolve
            signal?.addEventListener('abort', () => resolve(), { once: true })
          })
      }
    },
  }
  return { provider, push, finish }
}

const stored = (list: Partial<Conversation>[], activeId: string | null = null) =>
  localStorage.setItem(
    CONVERSATIONS_KEY,
    JSON.stringify({
      activeId,
      conversations: list.map((c, i) => ({
        id: `c${i}`,
        title: `Conversa ${i}`,
        presetId: 'assistente',
        messages: [],
        createdAt: i,
        updatedAt: i,
        ...c,
      })),
    }),
  )

beforeEach(() => {
  vi.spyOn(providers, 'createProvider').mockImplementation(fastMock)
})

describe('App', () => {
  it('mostra a tela de boas-vindas e envia uma sugestão', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByRole('heading', { name: /como posso ajudar/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Como funciona o useEffect no React?' }))
    expect(await screen.findByRole('heading', { name: 'Hooks no React' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copiar resposta' })).toBeInTheDocument()
    // conversa criada e titulada automaticamente
    expect(screen.getAllByText('Como funciona o useEffect no React?').length).toBeGreaterThan(1)
  })

  it('envia com Enter, mantém Shift+Enter como quebra de linha e limpa o campo', async () => {
    const user = userEvent.setup()
    render(<App />)
    const box = screen.getByLabelText('Mensagem')
    await user.type(box, 'linha 1{Shift>}{Enter}{/Shift}linha 2')
    expect(box).toHaveValue('linha 1\nlinha 2')
    await user.type(box, '{Enter}')
    expect(box).toHaveValue('')
    expect(await screen.findByText(/linha 1\s+linha 2/, { selector: '.bubble' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled())
  })

  it('persiste conversas no localStorage', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Mensagem'), 'olá{Enter}')
    await screen.findByRole('button', { name: 'Copiar resposta' })
    const saved = JSON.parse(localStorage.getItem(CONVERSATIONS_KEY)!)
    expect(saved.conversations).toHaveLength(1)
    expect(saved.conversations[0].messages.map((m: { role: string }) => m.role)).toEqual(['user', 'assistant'])
  })

  it('mostra o texto em streaming e permite parar a geração, mantendo o parcial', async () => {
    const user = userEvent.setup()
    const c = controllable()
    vi.spyOn(providers, 'createProvider').mockReturnValue(c.provider)
    render(<App />)
    await user.type(screen.getByLabelText('Mensagem'), 'pergunta{Enter}')
    c.push('Primeira parte ')
    expect(await screen.findByText(/Primeira parte/)).toBeInTheDocument()
    const stop = screen.getByRole('button', { name: /parar/i })
    await user.click(stop)
    await waitFor(() => expect(screen.queryByRole('button', { name: /parar/i })).not.toBeInTheDocument())
    expect(screen.getByText(/Primeira parte/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeInTheDocument()
  })

  it('exibe erro do provedor na mensagem', async () => {
    const user = userEvent.setup()
    vi.spyOn(providers, 'createProvider').mockReturnValue({
      name: 'falha',
      // eslint-disable-next-line require-yield
      async *stream() {
        throw new providers.ProviderError('Chave de API inválida (HTTP 401).')
      },
    })
    render(<App />)
    await user.type(screen.getByLabelText('Mensagem'), 'oi{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('Chave de API inválida')
  })

  it('cria, seleciona, renomeia e exclui conversas', async () => {
    stored([{ title: 'Alpha' }, { title: 'Beta' }], 'c0')
    const user = userEvent.setup()
    render(<App />)
    const nav = screen.getByRole('complementary', { name: 'Conversas' })
    expect(within(nav).getAllByRole('listitem')).toHaveLength(2)

    await user.click(within(nav).getByRole('button', { name: '＋ Nova conversa' }))
    expect(within(nav).getAllByRole('listitem')).toHaveLength(3)

    await user.click(within(nav).getByRole('button', { name: 'Alpha' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Alpha' })).toBeInTheDocument()

    await user.click(within(nav).getByRole('button', { name: 'Renomear Alpha' }))
    const input = screen.getByLabelText('Novo nome da conversa')
    await user.clear(input)
    await user.type(input, 'Estudos de React{Enter}')
    expect(screen.getByRole('heading', { level: 1, name: 'Estudos de React' })).toBeInTheDocument()

    await user.click(within(nav).getByRole('button', { name: 'Excluir Estudos de React' }))
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }))
    expect(within(nav).queryByText('Estudos de React')).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(CONVERSATIONS_KEY)!).conversations).toHaveLength(2)
  })

  it('troca o preset da conversa e usa o prompt correspondente', async () => {
    const user = userEvent.setup()
    const spy = vi.fn()
    vi.spyOn(providers, 'createProvider').mockReturnValue({
      name: 'espião',
      async *stream(req: StreamRequest) {
        spy(req.messages)
        yield 'ok'
      },
    })
    render(<App />)
    await user.selectOptions(screen.getByLabelText('Modo'), 'revisor-codigo')
    await user.type(screen.getByLabelText('Mensagem'), 'revise{Enter}')
    await waitFor(() => expect(spy).toHaveBeenCalled())
    const sent = spy.mock.calls[0][0]
    expect(sent[0].role).toBe('system')
    expect(sent[0].content).toContain('code review')
    expect(sent[1]).toEqual({ role: 'user', content: 'revise' })
    expect(JSON.parse(localStorage.getItem(CONVERSATIONS_KEY)!).conversations[0].presetId).toBe('revisor-codigo')
  })

  it('envia o histórico anterior ao provedor', async () => {
    const user = userEvent.setup()
    const spy = vi.fn()
    vi.spyOn(providers, 'createProvider').mockReturnValue({
      name: 'espião',
      async *stream(req: StreamRequest) {
        spy(req.messages)
        yield `resposta ${spy.mock.calls.length}`
      },
    })
    render(<App />)
    await user.type(screen.getByLabelText('Mensagem'), 'primeira{Enter}')
    await screen.findByText('resposta 1')
    await waitFor(() => expect(screen.getByLabelText('Mensagem')).toBeEnabled())
    await user.type(screen.getByLabelText('Mensagem'), 'segunda{Enter}')
    await screen.findByText('resposta 2')
    expect(spy.mock.calls[1][0].map((m: { content: string }) => m.content).slice(1)).toEqual(['primeira', 'resposta 1', 'segunda'])
  })

  it('salva as configurações do provedor OpenAI-compatível apenas no localStorage', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Abrir configurações' }))
    const dialog = screen.getByRole('dialog', { name: 'Configurações' })
    expect(within(dialog).queryByLabelText('Chave de API')).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('radio', { name: /OpenAI-compatível/ }))

    const key = within(dialog).getByLabelText('Chave de API')
    expect(key).toHaveAttribute('type', 'password')
    await user.type(key, 'sk-segredo')
    const model = within(dialog).getByLabelText('Modelo')
    await user.clear(model)
    await user.type(model, 'llama3')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY)!)).toMatchObject({ provider: 'openai', model: 'llama3', apiKey: 'sk-segredo' })
    expect(screen.getByTitle('Provedor ativo')).toHaveTextContent('llama3')
  })

  it('valida a URL base nas configurações', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Abrir configurações' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('radio', { name: /OpenAI-compatível/ }))
    const url = within(dialog).getByLabelText('URL base')
    await user.clear(url)
    await user.type(url, 'localhost')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('URL base válida')
    expect(localStorage.getItem(SETTINGS_KEY)).toBeNull()
  })

  it('alterna o tema claro/escuro', async () => {
    const user = userEvent.setup()
    localStorage.setItem('chat-theme', 'light')
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Ativar tema escuro' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('chat-theme')).toBe('dark')
  })

  it('ignora dados corrompidos no localStorage', () => {
    localStorage.setItem(CONVERSATIONS_KEY, '{ruim')
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ provider: 'x' }))
    render(<App />)
    expect(screen.getByText('Nenhuma conversa ainda.')).toBeInTheDocument()
    expect(screen.getByTitle('Provedor ativo')).toHaveTextContent('Mock')
  })
})
