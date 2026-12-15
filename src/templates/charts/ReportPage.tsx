import { useMemo, useState } from 'react'
import { addDaysToKey, formatCurrency, formatDate, formatNumber, toDateKey } from '../../ui-kit/locale'
import { PageHeader } from '../../ui-kit/PageHeader'
import { StateView } from '../../ui-kit/StateView'
import { SegmentedFilter } from '../../ui-kit/Toolbar'
import { BarChart } from './BarChart'
import { ChartCard, ChartTable } from './ChartCard'
import { Heatmap } from './Heatmap'
import { LineChart } from './LineChart'
import { Meter, type MeterTone } from './Meter'
import { RankedBars } from './RankedBars'
import {
  buildSalesReport,
  channelOrder,
  goalAttainment,
  prepareRecords,
  reportPeriods,
  WEEKDAY_LABELS,
  type ReportPeriod,
} from './report'
import { changeRatio, formatCompactWon, formatPercent } from './scale'
import { ShareBar } from './ShareBar'
import { StatTile } from './StatTile'
import type { ChartColor, ChartSeries, SalesRecord } from './types'

export interface ReportPageProps {
  /** 판매 기록 (주문 한 건 = 한 줄). 비교 기간까지 보려면 최근 2년 치를 넘긴다. */
  records: SalesRecord[]
  /** 기준일 'YYYY-MM-DD'. 집계는 이 날의 전날까지 한다. 기본값: 오늘 */
  today?: string
  /** 채널별 월 매출 목표. 없으면 목표 달성률 카드를 숨긴다. */
  monthlyTargets?: Record<string, number>
  /** 채널 색 순서. 없으면 전체 기록의 매출이 큰 순서로 정한다 (기간을 바꿔도 색이 그대로다). */
  channels?: string[]
  initialPeriod?: ReportPeriod
  onPeriodChange?: (period: ReportPeriod) => void
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  title?: string
}

const HOURS = Array.from({ length: 24 }, (_, h) => String(h))
const bucketUnit: Record<ReportPeriod, string> = { '7d': '일별', '30d': '일별', '13w': '주별', '12m': '월별' }
const previousName: Record<ReportPeriod, string> = { '7d': '이전 7일', '30d': '이전 30일', '13w': '이전 13주', '12m': '전년 같은 기간' }

const won = (v: number) => formatCurrency(v)
const count = (v: number) => `${formatNumber(v)}건`

/** 목표 대비 비율의 상태: 100% 이상 달성, 80% 미만 주의, 60% 미만 위험 */
function goalTone(rate: number): MeterTone {
  if (rate >= 1) return 'success'
  if (rate < 0.6) return 'danger'
  if (rate < 0.8) return 'warning'
  return 'default'
}

/** 판매 실적 리포트: 기간 하나로 지표·추이·채널·분류·시간대·목표를 함께 본다. */
export function ReportPage({
  records,
  today: todayProp,
  monthlyTargets,
  channels: channelsProp,
  initialPeriod = '30d',
  onPeriodChange,
  loading,
  error,
  onRetry,
  title = '판매 실적',
}: ReportPageProps) {
  const [period, setPeriod] = useState<ReportPeriod>(initialPeriod)
  const [today] = useState(() => todayProp ?? toDateKey(new Date()))
  const end = addDaysToKey(todayProp ?? today, -1)
  const prepared = useMemo(() => prepareRecords(records), [records])
  const channels = useMemo(() => channelsProp ?? channelOrder(records), [channelsProp, records])
  const report = useMemo(() => buildSalesReport(prepared, { period, end, channels }), [prepared, period, end, channels])

  const header = (
    <PageHeader title={title} description="기간을 고르면 아래 숫자와 차트가 모두 같은 기간으로 바뀝니다. 오늘은 집계 중이라 어제까지 셉니다." />
  )
  if (loading || error || records.length === 0) {
    return (
      <div className="erp-page">
        {header}
        <div className="erp-panel">
          {loading ? (
            <StateView kind="loading" />
          ) : error ? (
            <StateView kind="error" description={error} onRetry={onRetry} />
          ) : (
            <StateView kind="empty" title="판매 기록이 없습니다" description="주문이 쌓이면 기간별 실적을 보여줍니다." />
          )}
        </div>
      </div>
    )
  }

  const periodInfo = reportPeriods.find((p) => p.value === period) ?? reportPeriods[1]!
  const { current, previous, buckets } = report
  const labels = buckets.map((b) => b.label)
  const titles = buckets.map((b) => b.title)
  const partialLast = buckets.at(-1)?.partial ?? false
  const range = `${formatDate(`${buckets[0]?.from}T12:00:00`)} ~ ${formatDate(`${end}T12:00:00`)}`
  const unit = bucketUnit[period]
  const prevName = previousName[period]
  const colorOf = (name: string): ChartColor => {
    const index = channels.indexOf(name)
    return index >= 0 && index < 6 ? ((index + 1) as ChartColor) : 'muted'
  }
  const channelSeries: ChartSeries[] = report.channels.map((c) => ({ name: c.name, values: c.values, color: colorOf(c.name) }))
  const goals = monthlyTargets ? goalAttainment(report.channels, monthlyTargets, report.days) : []
  const busiest = report.heatmap
    .flatMap((row, r) => row.map((v, h) => ({ v, r, h })))
    .reduce((a, b) => (b.v > a.v ? b : a), { v: 0, r: 0, h: 0 })

  function changePeriod(next: ReportPeriod) {
    setPeriod(next)
    onPeriodChange?.(next)
  }

  return (
    <div className="erp-page chr-report">
      {header}
      <div className="chr-filters">
        <SegmentedFilter label="기간" options={reportPeriods} value={period} onChange={changePeriod} />
        <p className="chr-filters__range">
          <span className="erp-num">{range}</span> · {periodInfo.compareLabel}
        </p>
      </div>

      <section className="chr-kpis" aria-label="주요 지표">
        <StatTile
          size="lg"
          label="매출"
          value={formatCompactWon(current.revenue)}
          change={changeRatio(current.revenue, previous.revenue)}
          changeLabel={periodInfo.compareLabel}
          trend={report.trend.revenue}
          hint={won(current.revenue)}
        />
        <StatTile
          label="주문 수"
          value={count(current.orders)}
          change={changeRatio(current.orders, previous.orders)}
          changeLabel={periodInfo.compareLabel}
          trend={report.trend.orders}
        />
        <StatTile
          label="평균 주문 금액"
          value={won(current.averageOrder)}
          change={changeRatio(current.averageOrder, previous.averageOrder)}
          changeLabel={periodInfo.compareLabel}
          trend={report.trend.averageOrder}
        />
        <StatTile
          label="취소율"
          value={formatPercent(current.cancelRate)}
          change={current.cancelRate - previous.cancelRate}
          changeUnit="%p"
          changeLabel={periodInfo.compareLabel}
          goodDirection="down"
          trend={report.trend.cancelRate}
          hint={`취소 ${count(current.cancelled)}`}
        />
      </section>

      <div className="chr-report__grid">
        <ChartCard
          className="chr-span-2"
          title="매출 추이"
          description={`${unit} 결제 금액 · ${prevName}과 비교`}
          legend={[
            { name: '이번 기간', color: 'accent', shape: 'line' },
            { name: prevName, color: 'muted', shape: 'line' },
          ]}
          table={
            <ChartTable
              caption={`${unit} 매출`}
              columns={['구간', '이번 기간', prevName]}
              rows={buckets.map((b, i) => [b.title, won(report.trend.revenue[i] ?? 0), won(report.previousRevenue[i] ?? 0)])}
            />
          }
        >
          <LineChart
            labels={labels}
            titles={titles}
            series={[
              { name: '이번 기간', values: report.trend.revenue, color: 'accent' },
              { name: prevName, values: report.previousRevenue, color: 'muted' },
            ]}
            formatValue={formatCompactWon}
            partialLast={partialLast}
            summary={`${periodInfo.label} ${unit} 매출 선 차트. 합계 ${formatCompactWon(current.revenue)}, ${prevName} ${formatCompactWon(previous.revenue)}.`}
          />
        </ChartCard>

        <ChartCard
          title="채널 비중"
          description="이번 기간 매출 기준"
          table={
            <ChartTable
              caption="채널별 매출과 비중"
              columns={['채널', '매출', '주문 수', '비중']}
              rows={report.channels.map((c) => [c.name, won(c.revenue), count(c.orders), formatPercent(c.share)])}
            />
          }
        >
          <ShareBar
            label="채널별 매출 비중"
            items={report.channels.map((c) => ({ name: c.name, value: c.revenue, color: colorOf(c.name) }))}
            formatValue={formatCompactWon}
          />
        </ChartCard>

        <ChartCard
          className="chr-span-2"
          title="채널별 매출"
          description={`${unit} 결제 금액을 채널별로 쌓았습니다`}
          legend={channelSeries.map((s) => ({ name: s.name, color: s.color }))}
          table={
            <ChartTable
              caption={`${unit} 채널별 매출`}
              columns={['구간', ...channelSeries.map((s) => s.name), '합계']}
              rows={buckets.map((b, i) => [
                b.title,
                ...channelSeries.map((s) => won(s.values[i] ?? 0)),
                won(report.trend.revenue[i] ?? 0),
              ])}
            />
          }
        >
          <BarChart
            labels={labels}
            titles={titles}
            series={channelSeries}
            formatValue={formatCompactWon}
            partialLast={partialLast}
            summary={`${periodInfo.label} ${unit} 채널별 매출 쌓은 막대 차트. ${report.channels.map((c) => `${c.name} ${formatCompactWon(c.revenue)}`).join(', ')}.`}
          />
        </ChartCard>

        {goals.length > 0 && (
          <ChartCard
            title="목표 달성률"
            description={`채널별 · 월 목표를 ${formatNumber(report.days)}일로 환산`}
            footnote="100% 이상 달성, 80% 미만 주의, 60% 미만 위험으로 표시합니다."
          >
            <div className="chr-meters">
              {goals.map((g) => (
                <Meter
                  key={g.name}
                  label={g.name}
                  ratio={g.rate}
                  valueText={formatPercent(g.rate, 0)}
                  tone={goalTone(g.rate)}
                  detail={`${formatCompactWon(g.actual)} / ${formatCompactWon(g.target)}`}
                />
              ))}
            </div>
          </ChartCard>
        )}

        <ChartCard
          title="분류별 매출"
          description="매출이 큰 순서"
          table={
            <ChartTable
              caption="상품 분류별 매출"
              columns={['분류', '매출', '비중']}
              rows={report.categories.map((c) => [c.name, won(c.revenue), formatPercent(c.share)])}
            />
          }
        >
          <RankedBars
            label="상품 분류별 매출"
            items={report.categories.map((c) => ({ name: c.name, value: c.revenue }))}
            formatValue={formatCompactWon}
            showShare
          />
        </ChartCard>

        <ChartCard
          className="chr-span-2"
          title="요일·시간대별 주문"
          description={`주문 수 · 가장 많은 때: ${WEEKDAY_LABELS[busiest.r]}요일 ${busiest.h}시 (${count(busiest.v)})`}
          table={
            <ChartTable
              caption="요일·시간대별 주문 수"
              columns={['시', ...WEEKDAY_LABELS.map((d) => `${d}요일`)]}
              rows={HOURS.map((h, i) => [`${h}시`, ...report.heatmap.map((row) => formatNumber(row[i] ?? 0))])}
            />
          }
        >
          <Heatmap
            rows={WEEKDAY_LABELS}
            columns={HOURS}
            values={report.heatmap}
            formatValue={count}
            cellTitle={(r, c) => `${WEEKDAY_LABELS[r]}요일 ${c}시`}
            summary={`${periodInfo.label} 요일·시간대별 주문 수 히트맵. 가장 많은 때는 ${WEEKDAY_LABELS[busiest.r]}요일 ${busiest.h}시 ${count(busiest.v)}.`}
          />
        </ChartCard>
      </div>
    </div>
  )
}
