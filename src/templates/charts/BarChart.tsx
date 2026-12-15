import { chartColor, colorStyle } from './ChartCard'
import { axisFormatter, niceTicks } from './scale'
import type { ChartSeries } from './types'
import { TooltipContent, XYFrame } from './XYFrame'

export interface BarChartProps {
  /** x축 라벨 (짧게). 모든 계열의 values와 개수가 같다. */
  labels: string[]
  /** 툴팁 제목 (없으면 labels) */
  titles?: string[]
  /** 계열이 둘 이상이면 아래에서부터 이 순서로 쌓는다. */
  series: ChartSeries[]
  formatValue: (value: number) => string
  /** 세로축 눈금 형식 (없으면 금액 단위 자동: 만·억) */
  formatTick?: (value: number) => string
  /** 그림 영역 높이(px), 기본 220 */
  height?: number
  /** 스크린리더용 한 줄 요약 */
  summary: string
  /** 마지막 구간이 아직 집계 중이면 true: 마지막 막대를 흐리게 그린다. */
  partialLast?: boolean
}

/** 세로 막대 (계열이 여럿이면 쌓은 막대). 막대 하나가 툴팁 대상이고, 툴팁에는 그 칸의 모든 계열과 합계가 나온다. */
export function BarChart({ labels, titles = labels, series, formatValue, formatTick, height = 220, summary, partialLast }: BarChartProps) {
  const count = labels.length
  const totals = labels.map((_, i) => series.reduce((sum, s) => sum + (s.values[i] ?? 0), 0))
  const ticks = niceTicks(Math.max(0, ...totals))
  const top = ticks.at(-1) || 1
  const stacked = series.length > 1
  const last = count - 1
  const title = (i: number) => `${titles[i] ?? ''}${partialLast && i === last ? ' (집계 중)' : ''}`

  return (
    <XYFrame
      count={count}
      labels={labels}
      ticks={ticks}
      formatTick={formatTick ?? axisFormatter(top)}
      height={height}
      summary={summary}
      describe={(i) =>
        `${title(i)}: ${series.map((s) => `${s.name} ${formatValue(s.values[i] ?? 0)}`).join(', ')}${stacked ? `, 합계 ${formatValue(totals[i] ?? 0)}` : ''}`
      }
      renderTooltip={(i) => (
        <TooltipContent
          title={title(i)}
          // 쌓은 순서와 맞추려고 위쪽 계열부터 적는다.
          rows={[...series].reverse().map((s) => ({ name: s.name, value: formatValue(s.values[i] ?? 0), color: chartColor(s.color) }))}
          footer={stacked ? `합계 ${formatValue(totals[i] ?? 0)}` : undefined}
        />
      )}
    >
      {(active) => (
        <div className="chr-bars">
          {labels.map((label, i) => {
            const className = [
              'chr-bars__col',
              active !== null && active !== i && 'chr-bars__col--dim',
              partialLast && i === last && 'chr-bars__col--partial',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <div key={`${label}-${i}`} className={className}>
                <div className="chr-bars__stack" style={{ height: `${((totals[i] ?? 0) / top) * 100}%` }}>
                  {series.map((s) =>
                    (s.values[i] ?? 0) > 0 ? (
                      <span key={s.name} className="chr-bars__seg" style={{ ...colorStyle(s.color), flexGrow: s.values[i] }} />
                    ) : null,
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </XYFrame>
  )
}
