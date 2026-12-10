import { describe, expect, it, vi } from 'vitest'
import { mockAnswer } from '../mockAnswers'
import { PRESETS, getPreset } from '../presets'
import {
  DEFAULT_SETTINGS,
  MockProvider,
  OpenAICompatibleProvider,
  ProviderError,
  createProvider,
  tokenize,
} from '../providers'

const messages = (text: string, system = PRESETS[0].prompt) => [
  { role: 'system' as const, content: system },
  { role: 'user' as const, content: text },
]

const collect = async (gen: AsyncGenerator<string>) => {
  let out = ''
  for await (const t of gen) out += t
  return out
}

const sseResponse = (chunks: string[], init: ResponseInit = { status: 200 }) => {
  const enc = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      chunks.forEach((x) => c.enqueue(enc.encode(x)))
      c.close()
    },
  })
  return new Response(body, init)
}
const line = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`

describe('tokenize', () => {
  it('preserva o texto original ao juntar os pedaços', () => {
    const text = 'Olá  mundo!\n\n```js\nconst a = 1\n```\n'
    expect(tokenize(text).join('')).toBe(text)
  })
})

describe('MockProvider', () => {
  it('transmite a resposta completa em vários pedaços', async () => {
    const chunks: string[] = []
    for await (const t of new MockProvider(0).stream({ messages: messages('Como funciona o useEffect?') })) chunks.push(t)
    expect(chunks.length).toBeGreaterThan(10)
    expect(chunks.join('')).toBe(mockAnswer('Como funciona o useEffect?', PRESETS[0].prompt))
    expect(chunks.join('')).toContain('```tsx')
  })

  it('interrompe com AbortError ao cancelar', async () => {
    const ctrl = new AbortController()
    const gen = new MockProvider(1).stream({ messages: messages('oi'), signal: ctrl.signal })
    await gen.next()
    ctrl.abort()
    await expect(collect(gen)).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('não inicia se o sinal já estiver cancelado', async () => {
    const ctrl = new AbortController()
    ctrl.abort()
    await expect(collect(new MockProvider(1).stream({ messages: messages('oi'), signal: ctrl.signal }))).rejects.toMatchObject({ name: 'AbortError' })
  })
})

describe('mockAnswer', () => {
  it('responde de acordo com o tema da pergunta', () => {
    expect(mockAnswer('Explique generics em TypeScript')).toContain('TypeScript')
    expect(mockAnswer('Como escrever um bom prompt?')).toContain('few-shot')
    expect(mockAnswer('Olá!')).toContain('Olá')
  })
  it('usa resposta padrão para assuntos desconhecidos e cita a pergunta', () => {
    expect(mockAnswer('qual a capital da Mongólia?')).toContain('capital da Mongólia')
  })
  it('adapta a resposta ao preset ativo', () => {
    const code = '```js\nvar x = 1\n```'
    const review = mockAnswer(`revise ${code}`, getPreset('revisor-codigo').prompt)
    expect(review).toContain('Revisão de código')
    expect(review).toContain('var x = 1')
    expect(mockAnswer('i has a dog', getPreset('professor-ingles').prompt)).toContain('Suggested version')
    expect(mockAnswer('resuma isso', getPreset('engenheiro-prompts').prompt)).toContain('Prompt melhorado')
  })
  it('sempre sinaliza que a resposta é simulada', () => {
    expect(mockAnswer('x')).toContain('simulada')
  })
})

describe('OpenAICompatibleProvider', () => {
  const config = { baseUrl: 'https://api.exemplo.com/v1/', model: 'meu-modelo', apiKey: 'sk-teste' }

  it('envia a requisição correta e transmite o conteúdo', async () => {
    const fetchMock = vi.fn().mockResolvedValue(sseResponse([line('Oi'), line(' você'), 'data: [DONE]\n\n']))
    const provider = new OpenAICompatibleProvider(config, fetchMock as unknown as typeof fetch)
    const text = await collect(provider.stream({ messages: messages('Olá') }))
    expect(text).toBe('Oi você')

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://api.exemplo.com/v1/chat/completions')
    expect(init.method).toBe('POST')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-teste')
    const body = JSON.parse(init.body as string)
    expect(body).toMatchObject({ model: 'meu-modelo', stream: true })
    expect(body.messages).toEqual(messages('Olá'))
  })

  it('não envia Authorization quando não há chave (servidores locais)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(sseResponse(['data: [DONE]\n\n']))
    const provider = new OpenAICompatibleProvider({ ...config, apiKey: '' }, fetchMock as unknown as typeof fetch)
    await collect(provider.stream({ messages: messages('x') }))
    const headers = (fetchMock.mock.calls[0][1] as RequestInit).headers as Record<string, string>
    expect(headers.Authorization).toBeUndefined()
  })

  it('traduz erro 401 em mensagem amigável', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'Incorrect API key' } }), { status: 401 }),
    )
    const provider = new OpenAICompatibleProvider(config, fetchMock as unknown as typeof fetch)
    const err = await collect(provider.stream({ messages: messages('x') })).catch((e) => e)
    expect(err).toBeInstanceOf(ProviderError)
    expect(err.message).toContain('Chave de API inválida')
    expect(err.message).toContain('Incorrect API key')
  })

  it('trata erro 429 e 500', async () => {
    const make = (status: number) =>
      new OpenAICompatibleProvider(config, vi.fn().mockResolvedValue(new Response('erro', { status })) as unknown as typeof fetch)
    expect((await collect(make(429).stream({ messages: [] })).catch((e) => e)).message).toContain('Limite')
    expect((await collect(make(500).stream({ messages: [] })).catch((e) => e)).message).toContain('HTTP 500')
  })

  it('converte falha de rede em ProviderError', async () => {
    const provider = new OpenAICompatibleProvider(config, vi.fn().mockRejectedValue(new TypeError('Failed to fetch')) as unknown as typeof fetch)
    const err = await collect(provider.stream({ messages: [] })).catch((e) => e)
    expect(err).toBeInstanceOf(ProviderError)
    expect(err.message).toContain('conectar')
  })

  it('propaga AbortError sem convertê-lo', async () => {
    const abort = new DOMException('Aborted', 'AbortError')
    const provider = new OpenAICompatibleProvider(config, vi.fn().mockRejectedValue(abort) as unknown as typeof fetch)
    await expect(collect(provider.stream({ messages: [] }))).rejects.toBe(abort)
  })
})

describe('createProvider', () => {
  it('usa o mock por padrão e o OpenAI-compatível quando configurado', () => {
    expect(createProvider(DEFAULT_SETTINGS)).toBeInstanceOf(MockProvider)
    expect(createProvider({ ...DEFAULT_SETTINGS, provider: 'openai' })).toBeInstanceOf(OpenAICompatibleProvider)
  })
})
