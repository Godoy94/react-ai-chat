import { useEffect, useRef, useState } from 'react'
import { copyToClipboard } from '../utils/text'

interface Props {
  getText: () => string
  label?: string
  className?: string
}

export function CopyButton({ getText, label = 'Copiar', className = '' }: Props) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const onClick = async () => {
    if (await copyToClipboard(getText())) {
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <button type="button" className={`copy-btn ${className}`} onClick={onClick} aria-live="polite">
      {copied ? '✓ Copiado!' : label}
    </button>
  )
}
