import type { ReactNode } from 'react'
import { StatusBadge, type StatusTone } from './StatusBadge'

export interface TimelineItem {
  id: string
  /** 처리 이름 (예: '승인 요청'). 배지로 표시된다. */
  label: string
  tone: StatusTone
  /** 이미 포맷된 시각 문자열 */
  time: string
  /** 처리한 사람 등 */
  actor?: string
  description?: ReactNode
}

interface TimelineProps {
  label: string
  items: TimelineItem[]
  emptyText?: string
}

/** 처리 이력. 오래된 것부터 순서대로 그린다. */
export function Timeline({ label, items, emptyText }: TimelineProps) {
  if (items.length === 0) return <p className="erp-muted">{emptyText}</p>
  return (
    <ol className="erp-timeline" aria-label={label}>
      {items.map((item) => (
        <li key={item.id} className={`erp-timeline__item erp-timeline__item--${item.tone}`}>
          <div className="erp-timeline__head">
            <StatusBadge tone={item.tone} label={item.label} />
            <span className="erp-timeline__time">{item.time}</span>
          </div>
          {item.actor && <p className="erp-timeline__actor">{item.actor}</p>}
          {item.description && <div className="erp-timeline__description">{item.description}</div>}
        </li>
      ))}
    </ol>
  )
}
