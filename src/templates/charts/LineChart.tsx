import { chartColor, colorStyle } from './ChartCard'
import { axisFormatter, niceTicks } from './scale'
import type { ChartSeries } from './types'
import { TooltipContent, XYFrame, xPercent } from './XYFrame'

export interface LineChartProps {
  /** x축 라벨 (짧게). 모든 계열의 values와 개수가 같다. */
  labels: string[]
  /** 툴팁 제목 (없으면 labels) */
  titles?: string[]
  /** 1~4개 권장. color가 'muted'인 계열(이전 기간 등)은 회색으로 아래에 깔린다. */
  series: ChartSeries[]
  formatValue: (value: number) => string
  /** 세로축 눈금 형식 (없으면 금액 단위 자동: 만·억) */
  formatTick?: (value: number) => string
  /** 그림 영역 높이(px), 기본 220 */
  height?: number
  /** 스크린리더용 한 줄 요약 (예: ‘최근 30일 일별 매출 선 차트, 합계 …’) */
  summary: string
  /** 마지막 구간이 아직 집계 중이면 true: 마지막 점을 속이 빈 점으로 그리고 툴팁에 ‘집계 중’을 붙인다. */
  partialLast?: boolean
  /** 첫 계열의 마지막 값을 선 끝에 적는다. 기본 true */
  endLabel?: boolean
}

/** 좌표: 가로 0~1000, 세로 0~1000 (위가 0). SVG를 늘려 그리고 선 굵기는 non-scaling-stroke로 2px을 지킨다. */
function linePath(values: number[], top: number) {
  return values
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${(xPercent(i, values.length) * 10).toFixed(1)},${(1000 - (v / top) * 1000).toFixed(1)}`)
    .join('')
}

/** 시간에 따른 추이. 마우스·키보드로 고른 위치에 세로선과 모든 계열의 값을 보여준다. */
export function LineChart({
  labels,
  titles = labels,
  series,
  formatValue,
  formatTick,
  height = 220,
  summary,
  partialLast,
  endLabel = true,
}: LineChartProps) {
  const count = labels.length
  const max = Math.max(0, ...series.flatMap((s) => s.values))
  const ticks = niceTicks(max)
  const top = ticks.at(-1) || 1
  const main = series.find((s) => s.color !== 'muted')
  // 계열이 하나뿐이면 아래 면을 옅게 칠한다.
  const area = main && series.filter((s) => s.color !== 'muted').length === 1 ? main : null
  // 회색 비교선이 먼저(아래), 강조선이 나중(위)에 그려지게 한다.
  const drawOrder = [...series].sort((a, b) => Number(b.color === 'muted') - Number(a.color === 'muted'))
  const last = count - 1
  const y = (v: number) => (v / top) * 100

  return (
    <XYFrame
      count={count}
      labels={labels}
      ticks={ticks}
      formatTick={formatTick ?? axisFormatter(top)}
      height={height}
      summary={summary}
      crosshair
      describe={(i) =>
        `${titles[i] ?? ''}${partialLast && i === last ? ' (집계 중)' : ''}: ${series.map((s) => `${s.name} ${formatValue(s.values[i] ?? 0)}`).join(', ')}`
      }
      renderTooltip={(i) => (
        <TooltipContent
          title={`${titles[i] ?? ''}${partialLast && i === last ? ' (집계 중)' : ''}`}
          rows={series.map((s) => ({ name: s.name, value: formatValue(s.values[i] ?? 0), color: chartColor(s.color) }))}
        />
      )}
    >
      {(active) => (
        <>
          <svg className="chr-line" viewBox="0 0 1000 1000" preserveAspectRatio="none">
            {area && count > 0 && (
              <path
                className="chr-line__area"
                style={colorStyle(area.color)}
                d={`${linePath(area.values, top)}L${(xPercent(last, count) * 10).toFixed(1)},1000L${(xPercent(0, count) * 10).toFixed(1)},1000Z`}
              />
            )}
            {drawOrder.map((s) => (
              <path
                key={s.name}
                className={s.color === 'muted' ? 'chr-line__path chr-line__path--muted' : 'chr-line__path'}
                style={colorStyle(s.color)}
                d={linePath(s.values, top)}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {main && count > 0 && active === null && (
            <>
              <span
                className={partialLast ? 'chr-dot chr-dot--open' : 'chr-dot'}
                style={{ ...colorStyle(main.color), left: `${xPercent(last, count)}%`, bottom: `${y(main.values[last] ?? 0)}%` }}
              />
              {endLabel && (
                <span className="chr-line__end erp-num" style={{ left: `${xPercent(last, count)}%`, bottom: `${y(main.values[last] ?? 0)}%` }}>
                  {formatValue(main.values[last] ?? 0)}
                </span>
              )}
            </>
          )}
          {active !== null &&
            drawOrder.map((s) => (
              <span
                key={s.name}
                className="chr-dot"
                style={{ ...colorStyle(s.color), left: `${xPercent(active, count)}%`, bottom: `${y(s.values[active] ?? 0)}%` }}
              />
            ))}
        </>
      )}
    </XYFrame>
  )
}
