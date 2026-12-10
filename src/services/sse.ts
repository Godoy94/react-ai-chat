/**
 * Extrai os trechos de texto (`choices[0].delta.content`) de uma resposta
 * em streaming no formato Server-Sent Events usado por APIs compatíveis com OpenAI.
 */
export const parseSSELine = (line: string): string | null | 'done' => {
  const trimmed = line.trim()
  if (!trimmed.startsWith('data:')) return null
  const payload = trimmed.slice(5).trim()
  if (!payload) return null
  if (payload === '[DONE]') return 'done'
  try {
    const json = JSON.parse(payload) as {
      choices?: { delta?: { content?: string | null } }[]
    }
    const text = json.choices?.[0]?.delta?.content
    return typeof text === 'string' && text.length > 0 ? text : null
  } catch {
    return null
  }
}

export async function* parseSSEStream(
  stream: ReadableStream<Uint8Array>,
): AsyncGenerator<string, void, void> {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split(/\r?\n/)
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        const result = parseSSELine(line)
        if (result === 'done') return
        if (result) yield result
      }
    }
    buffer += decoder.decode()
    const result = parseSSELine(buffer)
    if (result && result !== 'done') yield result
  } finally {
    reader.cancel().catch(() => {})
  }
}
