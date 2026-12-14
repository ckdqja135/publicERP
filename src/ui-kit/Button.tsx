import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'sm' | 'md'
  icon?: IconName
  /** 처리 중일 때 버튼을 잠그고 문구 앞에 진행 표시를 보여준다. */
  busy?: boolean
  children?: ReactNode
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  busy = false,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const classes = ['erp-btn', `erp-btn--${variant}`, `erp-btn--${size}`, className].filter(Boolean).join(' ')
  return (
    <button {...rest} type={type} className={classes} disabled={disabled || busy} aria-busy={busy || undefined}>
      {busy ? <span className="erp-spinner erp-spinner--inline" aria-hidden="true" /> : icon && <Icon name={icon} />}
      {children}
    </button>
  )
}

interface LinkButtonProps {
  href: string
  variant?: ButtonVariant
  size?: 'sm' | 'md'
  icon?: IconName
  children: ReactNode
  onClick?: () => void
}

/** 페이지 이동은 <a>로 해야 새 탭 열기·주소 복사 같은 브라우저 기능이 그대로 동작한다. */
export function LinkButton({ href, variant = 'secondary', size = 'md', icon, children, onClick }: LinkButtonProps) {
  return (
    <a href={href} className={`erp-btn erp-btn--${variant} erp-btn--${size}`} onClick={onClick}>
      {icon && <Icon name={icon} />}
      {children}
    </a>
  )
}
