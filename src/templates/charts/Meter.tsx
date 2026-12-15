import type { ReactNode } from 'react'
import { Icon, type IconName } from '../../ui-kit/Icon'

export type MeterTone = 'default' | 'success' | 'warning' | 'danger'

export interface MeterProps {
  label: string
  /** 기준 대비 비율 (1 = 100%). 1을 넘으면 막대는 가득 찬 채로 두고 글로 보여준다. */
  ratio: number
  /** 형식화한 비율 (예: ‘87%’) */
  valueText: string
  /** 아래 작은 글 (예: ‘2,310만 / 2,650만 원’) */
  detail?: ReactNode
  /** 상태 색. 기본값 외에는 아이콘이 함께 붙는다. */
  tone?: MeterTone
}

const toneIcon: Record<Exclude<MeterTone, 'default'>, IconName> = { success: 'check', warning: 'alert', danger: 'error' }

/** 한계·목표 대비 비율 막대. 채움 색이 상태를 나타내고, 빈 칸은 같은 색의 옅은 단계다. */
export function Meter({ label, ratio, valueText, detail, tone = 'default' }: MeterProps) {
  return (
    <div className={`chr-meter chr-meter--${tone}`}>
      <span className="chr-meter__label">{label}</span>
      <span className="chr-meter__value erp-num">
        {tone !== 'default' && <Icon name={toneIcon[tone]} size={13} />}
        {valueText}
      </span>
      <span className="chr-meter__track" aria-hidden="true">
        <span style={{ width: `${Math.min(Math.max(ratio, 0), 1) * 100}%` }} />
      </span>
      {detail && <span className="chr-meter__detail erp-num">{detail}</span>}
    </div>
  )
}
