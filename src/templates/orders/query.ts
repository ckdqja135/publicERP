import type { SortState } from '../../ui-kit/DataTable'
import { localeConfig, toDateKey } from '../../ui-kit/locale'
import { ORDER_STATUSES } from './status'
import type { Order, OrderStatus } from './types'

export type OrderSortKey = 'orderedAt' | 'totalAmount' | 'customerName'

/** 주문 목록의 검색·필터·정렬·페이지 상태 */
export interface OrderListQuery {
  keyword: string
  status: OrderStatus | 'all'
  /** 'YYYY-MM-DD' 또는 빈 문자열 */
  dateFrom: string
  dateTo: string
  sort: SortState<OrderSortKey>
  page: number
  pageSize: number
}

export const defaultOrderListQuery: OrderListQuery = {
  keyword: '',
  status: 'all',
  dateFrom: '',
  dateTo: '',
  sort: { key: 'orderedAt', direction: 'desc' },
  page: 1,
  pageSize: 20,
}

function matchesKeyword(order: Order, keyword: string) {
  const k = keyword.trim().toLowerCase()
  if (!k) return true
  return (
    order.id.toLowerCase().includes(k) ||
    order.customerName.toLowerCase().includes(k) ||
    order.channel.toLowerCase().includes(k) ||
    order.items.some((item) => item.name.toLowerCase().includes(k) || item.sku?.toLowerCase().includes(k))
  )
}

function matchesDate(order: Order, from: string, to: string) {
  if (!from && !to) return true
  const key = toDateKey(order.orderedAt)
  return (!from || key >= from) && (!to || key <= to)
}

/** 검색어·기간 조건만 적용한다 (상태별 건수를 셀 때 사용). */
function filterWithoutStatus(orders: Order[], query: OrderListQuery) {
  return orders.filter((o) => matchesKeyword(o, query.keyword) && matchesDate(o, query.dateFrom, query.dateTo))
}

export function sortOrders(orders: Order[], sort: SortState<OrderSortKey>): Order[] {
  const factor = sort.direction === 'asc' ? 1 : -1
  return [...orders].sort((a, b) => {
    let diff = 0
    if (sort.key === 'orderedAt') diff = a.orderedAt.localeCompare(b.orderedAt)
    else if (sort.key === 'totalAmount') diff = a.totalAmount - b.totalAmount
    else diff = a.customerName.localeCompare(b.customerName, localeConfig.locale)
    return diff * factor || b.orderedAt.localeCompare(a.orderedAt)
  })
}

export interface OrderQueryResult {
  /** 현재 페이지의 주문 */
  rows: Order[]
  /** 모든 조건을 적용한 건수 */
  filteredTotal: number
  /** 검색어·기간 조건 안에서 상태별 건수 (상태 필터 버튼에 표시) */
  statusCounts: Record<OrderStatus | 'all', number>
  /** 실제 적용된 페이지 (필터 결과가 줄어 범위를 벗어나면 마지막 페이지로 맞춘다) */
  page: number
}

export function queryOrders(orders: Order[], query: OrderListQuery): OrderQueryResult {
  const base = filterWithoutStatus(orders, query)
  const statusCounts = { all: base.length } as Record<OrderStatus | 'all', number>
  for (const s of ORDER_STATUSES) statusCounts[s] = 0
  for (const o of base) statusCounts[o.status] += 1

  const filtered = query.status === 'all' ? base : base.filter((o) => o.status === query.status)
  const sorted = sortOrders(filtered, query.sort)
  const lastPage = Math.max(1, Math.ceil(sorted.length / query.pageSize))
  const page = Math.min(Math.max(1, query.page), lastPage)
  const start = (page - 1) * query.pageSize
  return { rows: sorted.slice(start, start + query.pageSize), filteredTotal: sorted.length, statusCounts, page }
}

/** 상태별 주문 건수 (대시보드 등에서 사용) */
export function countOrdersByStatus(orders: Order[]): Record<OrderStatus, number> {
  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>
  for (const o of orders) counts[o.status] += 1
  return counts
}

export function isDefaultOrderFilter(query: OrderListQuery) {
  return query.keyword === '' && query.status === 'all' && query.dateFrom === '' && query.dateTo === ''
}
