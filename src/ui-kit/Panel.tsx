import { useId, type ReactNode } from 'react'

interface PanelProps {
  title: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
  /** 본문 여백 없이 표 등을 꽉 채울 때 */
  flush?: boolean
}

/** 상세·폼 화면의 구획. 제목은 h2로 렌더링한다. */
export function Panel({ title, actions, children, className, flush }: PanelProps) {
  const titleId = useId()
  return (
    <section className={['erp-panel', className].filter(Boolean).join(' ')} aria-labelledby={titleId}>
      <div className="erp-panel__header">
        <h2 id={titleId} className="erp-panel__title">
          {title}
        </h2>
        {actions && <div className="erp-panel__actions">{actions}</div>}
      </div>
      <div className={flush ? 'erp-panel__body erp-panel__body--flush' : 'erp-panel__body'}>{children}</div>
    </section>
  )
}

export interface DescriptionItem {
  label: string
  value: ReactNode
  /** 두 칸을 모두 차지하는 긴 항목 */
  wide?: boolean
}

export function DescriptionList({ items }: { items: DescriptionItem[] }) {
  return (
    <dl className="erp-dl">
      {items.map((item) => (
        <div key={item.label} className={item.wide ? 'erp-dl__item erp-dl__item--wide' : 'erp-dl__item'}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
