import { colorStyle } from './ChartCard'
import { formatPercent } from './scale'
import type { ChartColor } from './types'

export interface RankedBarsProps {
  /** 보여줄 순서대로 (보통 큰 값부터) */
  items: { name: string; value: number }[]
  formatValue: (value: number) => string
  /** 목록 이름 (스크린리더) */
  label: string
  /** 합계 대비 비율을 함께 적는다 */
  showShare?: boolean
  /** 한 가지 색만 쓴다 (기본: 강조색). 막대 길이가 값을 보여주므로 값에 따라 색을 바꾸지 않는다. */
  color?: ChartColor
}

/** 가로 막대 순위. 이름·값·비율을 글로 모두 적으므로 툴팁 없이 읽힌다. */
export function RankedBars({ items, formatValue, label, showShare, color = 'accent' }: RankedBarsProps) {
  const max = Math.max(0, ...items.map((i) => i.value))
  const total = items.reduce((sum, i) => sum + i.value, 0)
  return (
    <ol className="chr-rank" aria-label={label} style={colorStyle(color)}>
      {items.map((item) => (
        <li key={item.name} className="chr-rank__item">
          <span className="chr-rank__name">{item.name}</span>
          <span className="chr-rank__value erp-num">{formatValue(item.value)}</span>
          {showShare && <span className="chr-rank__share erp-num">{total > 0 ? formatPercent(item.value / total, 0) : '—'}</span>}
          <span className="chr-rank__track" aria-hidden="true">
            {item.value > 0 && <span style={{ width: `${(item.value / (max || 1)) * 100}%` }} />}
          </span>
        </li>
      ))}
    </ol>
  )
}
