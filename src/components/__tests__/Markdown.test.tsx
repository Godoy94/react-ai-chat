import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Markdown } from '../Markdown'

afterEach(() => vi.restoreAllMocks())

const sample = '## Título\n\nTexto com **negrito** e `inline`.\n\n- um\n- dois\n\n```js\nconst a = "x"\nconsole.log(a)\n```\n'

describe('Markdown', () => {
  it('renderiza títulos, listas e ênfase', () => {
    render(<Markdown>{sample}</Markdown>)
    expect(screen.getByRole('heading', { name: 'Título' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('negrito').tagName).toBe('STRONG')
  })

  it('aplica realce de sintaxe ao código com linguagem', () => {
    const { container } = render(<Markdown>{sample}</Markdown>)
    expect(container.querySelector('pre code.hljs')).not.toBeNull()
    expect(container.querySelector('.hljs-keyword')?.textContent).toBe('const')
    expect(container.querySelector('.hljs-string')).not.toBeNull()
    expect(screen.getByText('js')).toBeInTheDocument()
  })

  it('copia o código puro (sem marcação) pelo botão', async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    render(<Markdown>{sample}</Markdown>)
    await user.click(screen.getByRole('button', { name: 'Copiar código' }))
    expect(writeText).toHaveBeenCalledWith('const a = "x"\nconsole.log(a)')
    expect(await screen.findByText('✓ Copiado!')).toBeInTheDocument()
  })

  it('abre links externos em nova aba com rel seguro', () => {
    render(<Markdown>{'[site](https://exemplo.com)'}</Markdown>)
    const link = screen.getByRole('link', { name: 'site' })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('renderiza tabelas GFM e não executa HTML cru', () => {
    const { container } = render(<Markdown>{'| a | b |\n|---|---|\n| 1 | 2 |\n\n<script>alert(1)</script>'}</Markdown>)
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(container.querySelector('script')).toBeNull()
  })

  it('tolera bloco de código ainda incompleto durante o streaming', () => {
    const { container } = render(<Markdown>{'```ts\nconst x: number ='}</Markdown>)
    expect(container.querySelector('pre')).not.toBeNull()
  })
})
