import type { Settings, WireMessage } from '../types'
import { mockAnswer } from './mockAnswers'
import { parseSSEStream } from './sse'

export interface StreamRequest {
  messages: WireMessage[]
  signal?: AbortSignal
}

export interface ChatProvider {
  readonly name: string
  stream(request: StreamRequest): AsyncGenerator<string, void, void>
}

export class ProviderError extends Error {}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'))
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })

/** Divide o texto em pedaços pequenos (palavra + espaços) para simular tokens. */
export const tokenize = (text: string) => text.match(/\S+\s*|\s+/g) ?? []

export class MockProvider implements ChatProvider {
  readonly name = 'Mock (simulado)'
  constructor(private readonly delayMs = 22) {}

  async *stream({ messages, signal }: StreamRequest) {
    const system = messages.find((m) => m.role === 'system')?.content ?? ''
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content ?? ''
    await sleep(this.delayMs * 6, signal)
    for (const token of tokenize(mockAnswer(lastUser, system))) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
      yield token
      if (this.delayMs > 0) await sleep(this.delayMs, signal)
    }
  }
}

export class OpenAICompatibleProvider implements ChatProvider {
  readonly name: string
  constructor(
    private readonly config: Pick<Settings, 'baseUrl' | 'model' | 'apiKey'>,
    private readonly fetchImpl: typeof fetch = (...args) => fetch(...args),
  ) {
    this.name = `OpenAI-compatível (${config.model})`
  }

  async *stream({ messages, signal }: StreamRequest) {
    const { baseUrl, model, apiKey } = this.config
    const url = `${baseUrl.replace(/\/+$/, '')}/chat/completions`
    let response: Response
    try {
      response = await this.fetchImpl(url, {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify({ model, messages, stream: true }),
      })
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err
      throw new ProviderError(
        'Não foi possível conectar ao provedor. Verifique a URL base e sua conexão (e se a API permite CORS).',
      )
    }
    if (!response.ok) {
      throw new ProviderError(await describeHttpError(response))
    }
    if (!response.body) throw new ProviderError('O provedor não retornou um stream de resposta.')
    yield* parseSSEStream(response.body)
  }
}

export const describeHttpError = async (response: Response) => {
  let detail = ''
  try {
    const data = (await response.json()) as { error?: { message?: string } | string }
    detail = typeof data.error === 'string' ? data.error : (data.error?.message ?? '')
  } catch {
    /* corpo não é JSON */
  }
  if (response.status === 401 || response.status === 403) {
    return `Chave de API inválida ou sem permissão (HTTP ${response.status}).${detail ? ` ${detail}` : ''}`
  }
  if (response.status === 429) return `Limite de requisições atingido (HTTP 429). ${detail}`.trim()
  return `Erro do provedor (HTTP ${response.status}).${detail ? ` ${detail}` : ''}`
}

export const DEFAULT_SETTINGS: Settings = {
  provider: 'mock',
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
  apiKey: '',
}

export const createProvider = (settings: Settings): ChatProvider =>
  settings.provider === 'openai' ? new OpenAICompatibleProvider(settings) : new MockProvider()
