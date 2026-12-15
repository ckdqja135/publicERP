import type { ReactNode } from 'react'
import { Icon } from '../../ui-kit/Icon'
import { formatChange } from './scale'

export interface StatTileProps {
  label: string
  /** 형식화한 값 (예: ‘2,588만 원’) */
  value: string
  /** 비교 기간 대비 변화율 (0.12 = 12% 증가). null이면 ‘비교할 이전 값 없음’ */
  change?: number | null
  /** '%p'이면 change를 비율의 차이(퍼센트포인트)로 적는다. 취소율처럼 값 자체가 비율일 때 쓴다. */
  changeUnit?: '%' | '%p'
  /** 비교 기준 (예: ‘이전 30일 대비’) */
  changeLabel?: string
  /** 늘어나는 것이 좋은 값이면 'up'(기본), 줄어드는 것이 좋은 값(취소율·불량률 등)이면 'down' */
  goodDirection?: 'up' | 'down'
  /** 작은 추이 선 (오래된 값 → 최근 값) */
  trend?: number[]
  /** 화면의 대표 숫자 하나만 'lg' */
  size?: 'md' | 'lg'
  hint?: ReactNode
}

/** 숫자 하나와 비교 기간 대비 변화, 작은 추이 선. 변화는 색과 함께 화살표·부호로도 보여준다. */
export function StatTile({ label, value, change, changeUnit = '%', changeLabel, goodDirection = 'up', trend, size = 'md', hint }: StatTileProps) {
  let changeView: ReactNode = null
  if (change === null) {
    changeView = <span className="chr-stat__change chr-stat__change--flat">비교할 이전 값 없음</span>
  } else if (change !== undefined) {
    const text = formatChange(change, 1, changeUnit)
    const direction = text === `0${changeUnit}` ? 'flat' : change > 0 ? 'up' : 'down'
    const tone = direction === 'flat' ? 'flat' : direction === goodDirection ? 'good' : 'bad'
    changeView = (
      <span className={`chr-stat__change chr-stat__change--${tone}`}>
        <Icon name={direction === 'up' ? 'arrowUp' : direction === 'down' ? 'arrowDown' : 'minus'} size={13} />
        <strong className="erp-num">{text}</strong>
        {changeLabel && <span>{changeLabel}</span>}
        {tone !== 'flat' && <span className="erp-visually-hidden">{tone === 'good' ? ' (좋아짐)' : ' (나빠짐)'}</span>}
      </span>
    )
  }
  return (
    <div className={`chr-stat chr-stat--${size}`}>
      <span className="chr-stat__label">{label}</span>
      <span className="chr-stat__value">{value}</span>
      {changeView}
      {hint && <span className="chr-stat__hint">{hint}</span>}
      {trend && trend.length > 1 && <Sparkline values={trend} />}
    </div>
  )
}

/** 작은 추이 선. 흐린 선에 마지막 값만 강조색 점으로 찍는다. 값은 옆의 숫자와 차트가 전하므로 장식으로 숨긴다. */
export function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values)
  const min = Math.min(...values)
  const range = max - min || 1
  const point = (v: number, i: number) => [(i / (values.length - 1)) * 100, 28 - ((v - min) / range) * 26] as const
  const d = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${point(v, i).map((n) => n.toFixed(2)).join(',')}`).join('')
  const [lx, ly] = point(values.at(-1) ?? 0, values.length - 1)
  return (
    <span className="chr-spark" aria-hidden="true">
      <svg viewBox="0 0 100 30" preserveAspectRatio="none">
        <path d={d} vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="chr-spark__dot" style={{ left: `${lx}%`, top: `${(ly / 30) * 100}%` }} />
    </span>
  )
}
