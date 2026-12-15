// 차트 최소 예제: 지표 칸 + 선 차트 + 쌓은 막대 차트. 데이터는 배열로 넘긴다.
// 파일 위치: 내 프로젝트의 src/App.tsx, 가져온 코드는 src/erp/ 아래에 둔다.
import './erp/ui-kit/ui-kit.css'
import './erp/templates/charts/charts.css'
import { BarChart } from './erp/templates/charts/BarChart'
import { ChartCard, ChartTable } from './erp/templates/charts/ChartCard'
import { LineChart } from './erp/templates/charts/LineChart'
import { changeRatio, formatCompactWon } from './erp/templates/charts/scale'
import { StatTile } from './erp/templates/charts/StatTile'
import type { ChartSeries } from './erp/templates/charts/types'

// 내 시스템의 월별 집계를 이런 배열로 바꿔 넣는다 (단위: 원). 값의 개수는 라벨 개수와 같다.
const months = ['7월', '8월', '9월', '10월', '11월', '12월']
const thisYear = [18_200_000, 17_400_000, 19_900_000, 21_300_000, 22_800_000, 24_100_000]
const lastYear = [15_600_000, 15_100_000, 17_200_000, 18_000_000, 19_400_000, 21_700_000]
// color는 계열 색 순서(1~6). 같은 채널에는 늘 같은 번호를 준다.
const byChannel: ChartSeries[] = [
  { name: '자사몰', values: [7_100_000, 6_800_000, 7_700_000, 8_300_000, 8_900_000, 9_600_000], color: 1 },
  { name: '오픈마켓', values: [5_900_000, 5_500_000, 6_400_000, 6_900_000, 7_300_000, 7_500_000], color: 2 },
  { name: 'B2B 도매', values: [5_200_000, 5_100_000, 5_800_000, 6_100_000, 6_600_000, 7_000_000], color: 3 },
]
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

export default function App() {
  const total = sum(thisYear)
  return (
    <main style={{ display: 'grid', gap: 16, maxWidth: 960, margin: '0 auto', padding: 24 }}>
      <StatTile
        size="lg"
        label="하반기 매출"
        value={formatCompactWon(total)}
        change={changeRatio(total, sum(lastYear))}
        changeLabel="전년 같은 기간 대비"
        trend={thisYear}
      />
      <ChartCard
        title="월별 매출"
        description="올해와 작년 같은 달 비교"
        legend={[
          { name: '올해', color: 'accent', shape: 'line' },
          { name: '작년', color: 'muted', shape: 'line' },
        ]}
        table={
          <ChartTable
            caption="월별 매출"
            columns={['월', '올해', '작년']}
            rows={months.map((m, i) => [m, formatCompactWon(thisYear[i] ?? 0), formatCompactWon(lastYear[i] ?? 0)])}
          />
        }
      >
        <LineChart
          labels={months}
          series={[
            { name: '올해', values: thisYear, color: 'accent' },
            { name: '작년', values: lastYear, color: 'muted' },
          ]}
          formatValue={formatCompactWon}
          summary={`월별 매출 선 차트. 하반기 합계 ${formatCompactWon(total)}.`}
        />
      </ChartCard>
      <ChartCard title="채널별 매출" legend={byChannel.map((s) => ({ name: s.name, color: s.color }))}>
        <BarChart labels={months} series={byChannel} formatValue={formatCompactWon} summary="월별 채널별 매출 쌓은 막대 차트." />
      </ChartCard>
    </main>
  )
}
