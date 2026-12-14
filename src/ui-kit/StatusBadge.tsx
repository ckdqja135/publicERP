import { Icon, type IconName } from './Icon'

export type StatusTone = 'neutral' | 'info' | 'progress' | 'success' | 'warning' | 'danger'

/** 색과 함께 모양이 다른 아이콘을 붙여, 색을 구분하기 어려워도 상태를 알아볼 수 있게 한다. */
const toneIcon: Record<StatusTone, IconName> = {
  neutral: 'dot',
  info: 'info',
  progress: 'progress',
  success: 'check',
  warning: 'alert',
  danger: 'error',
}

interface StatusBadgeProps {
  tone: StatusTone
  label: string
  size?: 'sm' | 'md'
}

export function StatusBadge({ tone, label, size = 'sm' }: StatusBadgeProps) {
  return (
    <span className={`erp-badge erp-badge--${tone} erp-badge--${size}`}>
      <Icon name={toneIcon[tone]} size={size === 'sm' ? 12 : 14} />
      {label}
    </span>
  )
}
