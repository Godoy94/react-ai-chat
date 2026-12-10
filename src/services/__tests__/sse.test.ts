import { describe, expect, it } from 'vitest'
import { parseSSELine, parseSSEStream } from '../sse'

const delta = (content: string | null) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}`

const streamOf = (chunks: string[]) => {
  const enc = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((c) => controller.enqueue(enc.encode(c)))
      controller.close()
    },
  })
}

const collect = async (stream: ReadableStream<Uint8Array>) => {
  const out: string[] = []
  for await (const t of parseSSEStream(stream)) out.push(t)
  return out
}

describe('parseSSELine', () => {
  it('extrai o texto do delta', () => {
    expect(parseSSELine(delta('Olá'))).toBe('Olá')
  })
  it('detecta [DONE]', () => {
    expect(parseSSELine('data: [DONE]')).toBe('done')
  })
  it('ignora linhas vazias, comentários, eventos e JSON inválido', () => {
    expect(parseSSELine('')).toBeNull()
    expect(parseSSELine(': keep-alive')).toBeNull()
    expect(parseSSELine('event: ping')).toBeNull()
    expect(parseSSELine('data: {quebrado')).toBeNull()
  })
  it('ignora deltas sem conteúdo (ex.: role ou finish_reason)', () => {
    expect(parseSSELine(delta(null))).toBeNull()
    expect(parseSSELine('data: {"choices":[{"delta":{"role":"assistant"}}]}')).toBeNull()
    expect(parseSSELine('data: {"choices":[]}')).toBeNull()
  })
})

describe('parseSSEStream', () => {
  it('emite os trechos na ordem e encerra em [DONE]', async () => {
    const stream = streamOf([`${delta('Olá')}\n\n${delta(', mundo')}\n\ndata: [DONE]\n\n${delta('ignorado')}\n\n`])
    expect(await collect(stream)).toEqual(['Olá', ', mundo'])
  })

  it('reconstrói linhas divididas entre chunks de rede', async () => {
    const full = `${delta('abc')}\n\n${delta('def')}\n\n`
    const cut = [full.slice(0, 10), full.slice(10, 40), full.slice(40)]
    expect(await collect(streamOf(cut))).toEqual(['abc', 'def'])
  })

  it('suporta CRLF e caracteres multibyte divididos', async () => {
    const enc = new TextEncoder().encode(`${delta('ação ✓')}\r\n\r\n`)
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(enc.slice(0, 30))
        c.enqueue(enc.slice(30))
        c.close()
      },
    })
    expect(await collect(stream)).toEqual(['ação ✓'])
  })

  it('processa a última linha sem quebra final', async () => {
    expect(await collect(streamOf([delta('fim')]))).toEqual(['fim'])
  })
})
