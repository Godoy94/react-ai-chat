import { isValidElement, type ComponentPropsWithoutRef } from 'react'
import { nodeToText } from '../utils/text'
import { CopyButton } from './CopyButton'

const languageOf = (children: unknown) => {
  if (isValidElement<{ className?: string }>(children)) {
    const match = /language-([\w-]+)/.exec(children.props.className ?? '')
    if (match) return match[1]
  }
  return 'texto'
}

export function CodeBlock({ children, ...rest }: ComponentPropsWithoutRef<'pre'>) {
  const text = () => nodeToText(children).replace(/\n$/, '')
  return (
    <div className="code-block">
      <div className="code-head">
        <span className="code-lang">{languageOf(children)}</span>
        <CopyButton getText={text} label="Copiar código" />
      </div>
      <pre {...rest}>{children}</pre>
    </div>
  )
}
