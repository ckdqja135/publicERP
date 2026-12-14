import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export interface MetricProps {
  label: string
  value: ReactNode
  /** 경고가 필요한 수치는 warning·danger, 문제없음을 알리는 수치는 success. 아이콘과 함께 표시된다. */
  tone?: 'default' | 'warning' | 'danger' | 'success'
  hint?: ReactNode
  /** 링크로 쓸 때 */
  href?: string
  /** 필터 토글로 쓸 때. href와 함께 주면 이동 직전에 호출된다. */
  onClick?: () => void
  pressed?: boolean
}

const toneIcon: Record<'warning' | 'danger' | 'success', IconName> = { warning: 'alert', danger: 'error', success: 'check' }

/** 숫자 하나를 강조하는 작은 칸. 링크·토글 버튼·표시 전용으로 쓸 수 있다. */
export function Metric({ label, value, tone = 'default', hint, href, onClick, pressed }: MetricProps) {
  const className = `erp-metric erp-metric--${tone}${href || onClick ? ' erp-metric--interactive' : ''}`
  const content = (
    <>
      <span className="erp-metric__label">
        {tone !== 'default' && <Icon name={toneIcon[tone]} size={14} />}
        {label}
      </span>
      <span className="erp-metric__value">{value}</span>
      {hint && <span className="erp-metric__hint">{hint}</span>}
    </>
  )
  if (href) {
    return (
      <a className={className} href={href} onClick={onClick}>
        {content}
      </a>
    )
  }
  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick} aria-pressed={pressed}>
        {content}
      </button>
    )
  }
  return <div className={className}>{content}</div>
}

export function MetricGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="erp-metric-group" role="group" aria-label={label}>
      {children}
    </div>
  )
}
