import { colorStyle } from './ChartCard'
import { formatPercent } from './scale'
import type { ChartColor } from './types'

export interface ShareBarProps {
  /** 전체를 이루는 부분들 (6개 이하 권장, 나머지는 ‘기타’로 묶는다) */
  items: { name: string; value: number; color: ChartColor }[]
  formatValue: (value: number) => string
  /** 막대 이름 (스크린리더, 예: ‘채널별 매출 비중’) */
  label: string
}

/** 하나의 전체를 부분으로 나눈 얇은 막대와, 부분마다 이름·값·비율을 적은 목록. 목록의 색 표시가 범례를 대신한다. */
export function ShareBar({ items, formatValue, label }: ShareBarProps) {
  const total = items.reduce((sum, i) => sum + i.value, 0)
  const share = (value: number) => (total > 0 ? formatPercent(value / total, 0) : '—')
  return (
    <div className="chr-share">
      <div className="chr-share__bar" role="img" aria-label={`${label}: ${items.map((i) => `${i.name} ${share(i.value)}`).join(', ')}`}>
        {items
          .filter((i) => i.value > 0)
          .map((i) => (
            <span key={i.name} style={{ ...colorStyle(i.color), flexGrow: i.value }} />
          ))}
      </div>
      <ul className="chr-share__list">
        {items.map((i) => (
          <li key={i.name}>
            <span className="chr-key chr-key--box" style={colorStyle(i.color)} aria-hidden="true" />
            <span className="chr-share__name">{i.name}</span>
            <span className="chr-share__value erp-num">{formatValue(i.value)}</span>
            <span className="chr-share__pct erp-num">{share(i.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
