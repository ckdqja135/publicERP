/**
 * 판매 실적 리포트의 집계 규칙. 화면과 분리된 순수 함수라 서버에서 같은 숫자를 만들 때도 쓸 수 있다.
 * - 기간은 마지막 날(end, 보통 어제)로 끝나는 구간이고, 비교 기간은 바로 앞의 같은 길이(12개월은 전년 같은 기간)다.
 *   오늘은 아직 집계 중이라 기본으로 빼야 이전 기간과 공정하게 비교된다.
 * - 취소된 주문은 매출·주문 수·평균 금액에서 빼고 취소율에만 센다.
 */
import { addDaysToKey, localeConfig } from '../../ui-kit/locale'
import type { SalesRecord } from './types'

export type ReportPeriod = '7d' | '30d' | '13w' | '12m'

export const reportPeriods: { value: ReportPeriod; label: string; compareLabel: string }[] = [
  { value: '7d', label: '최근 7일', compareLabel: '이전 7일 대비' },
  { value: '30d', label: '최근 30일', compareLabel: '이전 30일 대비' },
  { value: '13w', label: '최근 13주', compareLabel: '이전 13주 대비' },
  { value: '12m', label: '최근 12개월', compareLabel: '전년 같은 기간 대비' },
]

export const WEEKDAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'] as const

/** 시간대를 반영한 날짜·요일·시각. 집계할 때마다 다시 계산하지 않도록 한 번만 만든다. */
export interface PreparedRecord extends SalesRecord {
  /** 'YYYY-MM-DD' */
  dateKey: string
  /** 0 = 월요일 … 6 = 일요일 */
  weekday: number
  /** 0~23 */
  hour: number
}

const partsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: localeConfig.timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
  weekday: 'short',
})
const weekdayIndex: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }

/** 주문 시각을 설정된 시간대(ui-kit/locale.ts)의 날짜·요일·시각으로 바꿔 둔다. */
export function prepareRecords(records: SalesRecord[]): PreparedRecord[] {
  return records.map((record) => {
    const parts: Record<string, string> = {}
    for (const p of partsFormatter.formatToParts(new Date(record.orderedAt))) parts[p.type] = p.value
    return {
      ...record,
      dateKey: `${parts.year}-${parts.month}-${parts.day}`,
      weekday: weekdayIndex[parts.weekday ?? ''] ?? 0,
      hour: Number(parts.hour) % 24,
    }
  })
}

export interface ReportBucket {
  /** 구간 첫날·마지막 날 'YYYY-MM-DD' (둘 다 포함) */
  from: string
  to: string
  /** 축 라벨 (짧게) */
  label: string
  /** 툴팁·표의 제목 */
  title: string
  /** 달의 중간에서 끊긴 구간 (12개월 보기의 마지막 달) */
  partial: boolean
}

function splitKey(key: string): [number, number, number] {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number]
  return [y, m, d]
}
const pad = (n: number) => String(n).padStart(2, '0')
const toKey = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()

/** y년 m월 (m은 범위를 넘어도 된다: 0 → 전년 12월) */
function normalizeMonth(y: number, m: number): [number, number] {
  const index = y * 12 + (m - 1)
  return [Math.floor(index / 12), (index % 12) + 1]
}

function dayTitle(key: string): string {
  const [y, m, d] = splitKey(key)
  const weekday = WEEKDAY_LABELS[(new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7]
  return `${m}월 ${d}일 (${weekday})`
}
const shortDay = (key: string) => {
  const [, m, d] = splitKey(key)
  return `${m}.${d}`
}

/** end(포함)로 끝나는 이번 기간의 구간들과, 같은 모양의 비교 기간 구간들. */
export function reportBuckets(period: ReportPeriod, end: string): { current: ReportBucket[]; previous: ReportBucket[] } {
  if (period === '12m') {
    const [ty, tm, td] = splitKey(end)
    const months = (yearShift: number) =>
      Array.from({ length: 12 }, (_, i) => {
        const [y, m] = normalizeMonth(ty - yearShift, tm - 11 + i)
        const last = i === 11
        const to = last ? toKey(y, m, Math.min(td, daysInMonth(y, m))) : toKey(y, m, daysInMonth(y, m))
        const partial = last && td < daysInMonth(y, m)
        return { from: toKey(y, m, 1), to, label: `${m}월`, title: `${y}년 ${m}월${partial ? ` (${td}일까지)` : ''}`, partial }
      })
    return { current: months(0), previous: months(1) }
  }
  const size = period === '13w' ? 7 : 1
  const count = period === '7d' ? 7 : period === '30d' ? 30 : 13
  const span = size * count
  const buckets = (shift: number) =>
    Array.from({ length: count }, (_, i) => {
      const to = addDaysToKey(end, -shift - (count - 1 - i) * size)
      const from = addDaysToKey(to, -(size - 1))
      return size === 1
        ? { from, to, label: shortDay(from), title: dayTitle(from), partial: false }
        : { from, to, label: shortDay(from), title: `${shortDay(from)} ~ ${shortDay(to)}`, partial: false }
    })
  return { current: buckets(0), previous: buckets(span) }
}

export interface PeriodSummary {
  /** 취소를 뺀 결제 금액 합 */
  revenue: number
  /** 취소를 뺀 주문 수 */
  orders: number
  /** 주문 1건당 평균 결제 금액 (주문이 없으면 0) */
  averageOrder: number
  cancelled: number
  /** 취소 주문 / 전체 주문 (주문이 없으면 0) */
  cancelRate: number
}

function summarizeCounts(revenue: number, orders: number, cancelled: number): PeriodSummary {
  const all = orders + cancelled
  return {
    revenue,
    orders,
    averageOrder: orders > 0 ? Math.round(revenue / orders) : 0,
    cancelled,
    cancelRate: all > 0 ? cancelled / all : 0,
  }
}

/** 채널 색 순서: 전체 기록의 매출이 큰 순. 기간을 바꿔도 같은 채널은 같은 색을 쓰도록 기간과 상관없이 정한다. */
export function channelOrder(records: SalesRecord[]): string[] {
  const totals = new Map<string, number>()
  for (const r of records) totals.set(r.channel, (totals.get(r.channel) ?? 0) + (r.cancelled ? 0 : r.amount))
  return [...totals].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name)
}

export interface ChannelResult {
  name: string
  revenue: number
  orders: number
  /** 이번 기간 매출에서 차지하는 비율 (0~1) */
  share: number
  /** 구간별 매출 */
  values: number[]
}

export interface SalesReport {
  period: ReportPeriod
  buckets: ReportBucket[]
  previousBuckets: ReportBucket[]
  current: PeriodSummary
  previous: PeriodSummary
  /** 이번 기간의 일 수 */
  days: number
  /** 구간별 값 */
  trend: { revenue: number[]; orders: number[]; averageOrder: number[]; cancelRate: number[] }
  /** 비교 기간의 구간별 매출 (이번 기간 구간과 같은 순서) */
  previousRevenue: number[]
  /** channelOrder 순서. 이번 기간에 기록이 없는 채널도 0으로 들어간다. */
  channels: ChannelResult[]
  /** 매출이 큰 순 */
  categories: { name: string; revenue: number; share: number }[]
  /** [요일 0=월…6=일][시 0~23] 주문 수 (취소 제외) */
  heatmap: number[][]
}

/** 날짜 키 → 구간 번호 */
function bucketIndex(buckets: ReportBucket[]): Map<string, number> {
  const map = new Map<string, number>()
  buckets.forEach((b, i) => {
    for (let key = b.from; key <= b.to; key = addDaysToKey(key, 1)) map.set(key, i)
  })
  return map
}

export function buildSalesReport(
  records: PreparedRecord[],
  options: { period: ReportPeriod; end: string; channels?: string[] },
): SalesReport {
  const { current: buckets, previous: previousBuckets } = reportBuckets(options.period, options.end)
  const channels = options.channels ?? channelOrder(records)
  const n = buckets.length
  const currentIndex = bucketIndex(buckets)
  const previousIndex = bucketIndex(previousBuckets)

  const revenue = new Array<number>(n).fill(0)
  const orders = new Array<number>(n).fill(0)
  const cancelled = new Array<number>(n).fill(0)
  const previousRevenue = new Array<number>(n).fill(0)
  let prevRevenue = 0
  let prevOrders = 0
  let prevCancelled = 0
  const byChannel = new Map(channels.map((name) => [name, { revenue: 0, orders: 0, values: new Array<number>(n).fill(0) }]))
  const byCategory = new Map<string, number>()
  const heatmap = WEEKDAY_LABELS.map(() => new Array<number>(24).fill(0))

  for (const r of records) {
    const i = currentIndex.get(r.dateKey)
    if (i !== undefined) {
      if (r.cancelled) {
        cancelled[i]! += 1
        continue
      }
      revenue[i]! += r.amount
      orders[i]! += 1
      let channel = byChannel.get(r.channel)
      if (!channel) {
        channel = { revenue: 0, orders: 0, values: new Array<number>(n).fill(0) }
        byChannel.set(r.channel, channel)
      }
      channel.revenue += r.amount
      channel.orders += 1
      channel.values[i]! += r.amount
      byCategory.set(r.category, (byCategory.get(r.category) ?? 0) + r.amount)
      heatmap[r.weekday]![r.hour]! += 1
      continue
    }
    const p = previousIndex.get(r.dateKey)
    if (p === undefined) continue
    if (r.cancelled) {
      prevCancelled += 1
    } else {
      prevRevenue += r.amount
      prevOrders += 1
      previousRevenue[p]! += r.amount
    }
  }

  const total = revenue.reduce((a, b) => a + b, 0)
  const totalOrders = orders.reduce((a, b) => a + b, 0)
  const totalCancelled = cancelled.reduce((a, b) => a + b, 0)
  const first = buckets[0]
  const last = buckets[n - 1]
  const days = first && last ? Math.round((Date.parse(last.to) - Date.parse(first.from)) / 86_400_000) + 1 : 0

  return {
    period: options.period,
    buckets,
    previousBuckets,
    current: summarizeCounts(total, totalOrders, totalCancelled),
    previous: summarizeCounts(prevRevenue, prevOrders, prevCancelled),
    days,
    trend: {
      revenue,
      orders,
      averageOrder: revenue.map((v, i) => (orders[i]! > 0 ? Math.round(v / orders[i]!) : 0)),
      cancelRate: cancelled.map((c, i) => (c + orders[i]! > 0 ? c / (c + orders[i]!) : 0)),
    },
    previousRevenue,
    channels: [...byChannel].map(([name, c]) => ({ name, ...c, share: total > 0 ? c.revenue / total : 0 })),
    categories: [...byCategory]
      .map(([name, value]) => ({ name, revenue: value, share: total > 0 ? value / total : 0 }))
      .sort((a, b) => b.revenue - a.revenue),
    heatmap,
  }
}

export interface GoalResult {
  name: string
  actual: number
  /** 기간 목표 = 월 목표 × 기간 일수 ÷ 30 */
  target: number
  /** actual / target */
  rate: number
}

/** 채널별 목표 달성률. 월 목표가 없는 채널은 빠진다. */
export function goalAttainment(channels: ChannelResult[], monthlyTargets: Record<string, number>, days: number): GoalResult[] {
  return channels
    .filter((c) => (monthlyTargets[c.name] ?? 0) > 0)
    .map((c) => {
      const target = Math.round(((monthlyTargets[c.name] ?? 0) * days) / 30)
      return { name: c.name, actual: c.revenue, target, rate: c.revenue / target }
    })
}
