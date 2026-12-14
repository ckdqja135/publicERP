import { useState } from 'react'
import { Button } from '../ui-kit/Button'
import { uiText } from '../ui-kit/locale'

/** 코드 표시 + 클립보드 복사. 복사에 실패하면 직접 선택하라고 알려준다. */
export function CodeBlock({ code, label }: { code: string; label: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <div className="gal-code">
      <div className="gal-code__bar">
        <span className="erp-mono">{label}</span>
        <span className="gal-code__status" role="status">
          {status === 'copied' ? uiText.copied : status === 'failed' ? uiText.copyFailed : ''}
        </span>
        <Button size="sm" icon="copy" onClick={() => void copy()}>
          {uiText.copy}
        </Button>
      </div>
      <pre className="gal-code__pre" tabIndex={0} aria-label={`${label} 코드`}>
        <code>{code}</code>
      </pre>
    </div>
  )
}
