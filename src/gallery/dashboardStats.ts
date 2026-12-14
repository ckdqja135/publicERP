/**
 * 데모 대시보드의 추가 패널(매출 추이·채널별 주문·최근 입출고·부서별 예산·최근 활동) 계산.
 * 모두 데모 데이터에서 바로 계산하므로, 데모에서 상태를 바꾸면 대시보드 숫자도 함께 바뀐다.
 */
import { getStockLevel, movementTypeMeta, stockLevelMeta, type StockLevel } from '../templates/inventory/stock'
import { orderStatusMeta } from '../templates/orders/status'
import type { Order, OrderStatus } from '../templates/orders/types'
import type { PurchaseRequest } from '../templates/purchases/types'
import { purchaseEventMeta, purchaseTotal } from '../templates/purchases/workflow'
import { addDaysToKey, formatDateTime, formatNumber, toDateKey } from '../ui-kit/locale'
import type { StatusTone } from '../ui-kit/StatusBadge'
import type { DemoData } from './demoStore'
import { paths } from './router'

const DAY = 86_400_000

/** 결제가 끝난 주문만 매출로 센다 (결제 대기·취소 제외). */
const PAID_STATUSES: OrderStatus[] = ['paid', 'preparing', 'shipped', 'delivered']

export interface DailySales {
  /** 'YYYY-MM-DD' */
  dateKey: string
  amount: number
}

/** 오늘을 포함한 최근 days일의 일별 결제 금액. 주문 시각의 날짜로 묶는다. */
export function dailySales(orders: Order[], now: Date, days = 14): DailySales[] {
  const sums = new Map<string, number>()
  for (const o of orders) {
    if (!PAID_STATUSES.includes(o.status)) continue
    const key = toDateKey(o.orderedAt)
    sums.set(key, (sums.get(key) ?? 0) + o.totalAmount)
  }
  const today = toDateKey(now)
  return Array.from({ length: days }, (_, i) => {
    const dateKey = addDaysToKey(today, i - days + 1)
    return { dateKey, amount: sums.get(dateKey) ?? 0 }
  })
}

/** 세로축 눈금(0 포함 steps+1개). 칸 크기는 1·2·2.5·5×10ⁿ원 중 max를 담는 가장 작은 값이고, 최소 1만 원이다. */
export function salesAxis(max: number, steps = 4): number[] {
  const raw = Math.max(max / steps, 10_000)
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow
  return Array.from({ length: steps + 1 }, (_, i) => step * i)
}

export interface ChannelCount {
  channel: string
  count: number
}

/** 최근 days일 동안 접수된 주문 수를 채널별로, 많은 순으로 센다. */
export function ordersByChannel(orders: Order[], now: Date, days = 30): ChannelCount[] {
  const from = now.getTime() - days * DAY
  const counts = new Map<string, number>()
  for (const o of orders) {
    if (new Date(o.orderedAt).getTime() < from) continue
    counts.set(o.channel, (counts.get(o.channel) ?? 0) + 1)
  }
  return [...counts].map(([channel, count]) => ({ channel, count })).sort((a, b) => b.count - a.count)
}

/** 부서별 월 구매 예산. 데모에서 정한 값이며, 구매 요청 템플릿의 데이터에는 예산이 없다. */
export const DEMO_MONTHLY_BUDGET: Record<string, number> = {
  경영지원팀: 500_000,
  영업팀: 300_000,
  물류팀: 800_000,
  개발팀: 1_000_000,
  마케팅팀: 1_500_000,
}

export interface BudgetUsage {
  department: string
  budget: number
  /** 최근 days일 안에 승인된 요청 금액 */
  approved: number
  /** 지금 승인 대기 중인 요청 금액 */
  waiting: number
  /** approved / budget */
  rate: number
}

/** 승인된 요청 금액을 예산과 비교한다. 집행률이 높은 부서부터. */
export function budgetUsage(purchases: PurchaseRequest[], now: Date, days = 30): BudgetUsage[] {
  const from = now.getTime() - days * DAY
  return Object.entries(DEMO_MONTHLY_BUDGET)
    .map(([department, budget]) => {
      let approved = 0
      let waiting = 0
      for (const p of purchases) {
        if (p.department !== department) continue
        if (p.status === 'submitted') waiting += purchaseTotal(p.lines)
        if (p.status === 'approved') {
          const approvedAt = p.history.filter((e) => e.type === 'approved').at(-1)?.at ?? p.updatedAt
          if (new Date(approvedAt).getTime() >= from) approved += purchaseTotal(p.lines)
        }
      }
      return { department, budget, approved, waiting, rate: approved / budget }
    })
    .sort((a, b) => b.rate - a.rate)
}

export interface Activity {
  /** ISO 8601 */
  at: string
  tone: StatusTone
  area: '주문' | '재고' | '구매 요청'
  /** 무슨 일인지 (예: '결제 완료', '27인치 모니터 출고 2개 → 부족으로 전환') */
  label: string
  link?: { href: string; label: string }
  /** 링크 뒤에 붙는 설명 (구매 요청 제목 등) */
  detail?: string
}

const levelChange: Record<StockLevel, string> = { out: '품절로', low: '부족으로', ok: '정상으로' }

const newestFirst = (a: { at: string }, b: { at: string }) => b.at.localeCompare(a.at)

/**
 * 주문·재고·구매 요청에서 각각 가장 최근 perArea건을 모아 최신순으로 합친다.
 * 기록이 많은 영역(주문)이 목록을 다 차지하지 않도록 영역별로 먼저 자른다.
 */
export function recentActivity(data: DemoData, perArea = 2): Activity[] {
  const latest = (list: Activity[]) => list.sort(newestFirst).slice(0, perArea)

  const orders = data.orders.flatMap((o) =>
    (o.history ?? []).map(
      (h): Activity => ({
        at: h.at,
        tone: h.from === null ? 'neutral' : orderStatusMeta[h.to].tone,
        area: '주문',
        label: h.from === null ? '주문 접수' : orderStatusMeta[h.to].label,
        link: { href: paths.order(o.id), label: o.id },
      }),
    ),
  )

  const items = new Map(data.stockItems.map((i) => [i.sku, i]))
  const stock = data.stockMovements.map((m): Activity => {
    const item = items.get(m.sku)
    const safetyStock = item?.safetyStock ?? 0
    const before = getStockLevel({ quantity: m.type === 'in' ? m.balanceAfter - m.quantity : m.balanceAfter + m.quantity, safetyStock })
    const after = getStockLevel({ quantity: m.balanceAfter, safetyStock })
    const changed = before !== after
    return {
      at: m.at,
      tone: changed ? stockLevelMeta[after].tone : 'neutral',
      area: '재고',
      label: `${item?.name ?? m.sku} ${movementTypeMeta[m.type].label} ${formatNumber(m.quantity)}${item?.unit ?? ''}${changed ? ` → ${levelChange[after]} 전환` : ''}`,
    }
  })

  const purchases = data.purchases.flatMap((p) =>
    p.history.map(
      (e): Activity => ({
        at: e.at,
        tone: purchaseEventMeta[e.type].tone,
        area: '구매 요청',
        label: purchaseEventMeta[e.type].label,
        link: { href: paths.purchase(p.id), label: p.id },
        detail: p.title,
      }),
    ),
  )

  return [...latest(orders), ...latest(stock), ...latest(purchases)].sort(newestFirst)
}

/** 'M.D' (차트 아래 날짜) */
export function shortDate(dateKey: string) {
  const [, m, d] = dateKey.split('-')
  return `${Number(m)}.${Number(d)}`
}

/** 오늘·어제는 낱말로, 그 전은 'M. D.'로 쓴 날짜와 'HH:MM' 시각 */
export function recentTime(iso: string, now: Date): { day: string; time: string } {
  const key = toDateKey(iso)
  const today = toDateKey(now)
  const [, m, d] = key.split('-')
  const day = key === today ? '오늘' : key === addDaysToKey(today, -1) ? '어제' : `${Number(m)}. ${Number(d)}.`
  return { day, time: formatDateTime(iso).slice(-5) }
}

/** 12,345,678 → '₩1,235만'. 1만 원 미만은 원 단위로 쓴다. */
export function formatManWon(amount: number) {
  return amount < 10_000 ? `₩${formatNumber(amount)}` : `₩${formatNumber(Math.round(amount / 10_000))}만`
}
