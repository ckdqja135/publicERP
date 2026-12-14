import { useEffect, useRef, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'
import { uiText } from './locale'

export type NoticeTone = 'info' | 'success' | 'warning' | 'danger'

const toneIcon: Record<NoticeTone, IconName> = {
  info: 'info',
  success: 'check',
  warning: 'alert',
  danger: 'error',
}

interface NoticeProps {
  tone: NoticeTone
  title?: ReactNode
  children?: ReactNode
  onDismiss?: () => void
  /** 화면에 그려지는 순간 스크린리더가 읽어야 하는 알림인지. 처리 결과 알림은 true. */
  live?: boolean
  /** 처리 결과처럼 사용자가 바로 확인해야 할 알림이면 나타날 때 포커스를 옮긴다. */
  focusOnMount?: boolean
  id?: string
}

/** 화면 안에 놓이는 알림. 처리 완료·경고·오류 문구를 같은 모양으로 보여준다. */
export function Notice({ tone, title, children, onDismiss, live = false, focusOnMount = false, id }: NoticeProps) {
  const ref = useRef<HTMLDivElement>(null)
  const role = live ? (tone === 'danger' ? 'alert' : 'status') : undefined
  useEffect(() => {
    if (focusOnMount) ref.current?.focus()
  }, [focusOnMount])
  return (
    <div
      ref={ref}
      id={id}
      className={`erp-notice erp-notice--${tone}`}
      role={role}
      tabIndex={focusOnMount ? -1 : undefined}
    >
      <Icon name={toneIcon[tone]} size={18} className="erp-notice__icon" />
      <div className="erp-notice__body">
        {title && <p className="erp-notice__title">{title}</p>}
        {children && <div className="erp-notice__text">{children}</div>}
      </div>
      {onDismiss && (
        <button type="button" className="erp-notice__dismiss" onClick={onDismiss} aria-label={uiText.dismiss}>
          <Icon name="x" />
        </button>
      )}
    </div>
  )
}
