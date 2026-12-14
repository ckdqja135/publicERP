import { describe, expect, it } from 'vitest'
import { createMockOrders } from './mockOrders'
import { defaultOrderListQuery, queryOrders } from './query'
import { changeOrderStatus, checkOrderStatusChange, ORDER_STATUSES, OrderStatusChangeError } from './status'
import type { Order } from './types'

const baseOrder: Order = {
  id: 'SO-1',
  orderedAt: '2026-12-01T01:00:00.000Z',
  customerName: '김서연',
  channel: '자사몰',
  items: [{ name: 'A4 복사용지', quantity: 2, unitPrice: 10000 }],
  totalAmount: 23000,
  status: 'pending',
}

describe('주문 상태 변경 규칙', () => {
  it('정상 흐름의 다음 단계와 취소는 허용한다', () => {
    expect(checkOrderStatusChange('pending', 'paid')).toEqual({ allowed: true })
    expect(checkOrderStatusChange('paid', 'preparing')).toEqual({ allowed: true })
    expect(checkOrderStatusChange('preparing', 'shipped')).toEqual({ allowed: true })
    expect(checkOrderStatusChange('shipped', 'delivered')).toEqual({ allowed: true })
    expect(checkOrderStatusChange('preparing', 'cancelled')).toEqual({ allowed: true })
  })

  it('허용되지 않는 변경은 이유와 함께 막는다', () => {
    const cases = [
      ['pending', 'shipped', "'결제 완료' 단계를 먼저"],
      ['shipped', 'cancelled', '배송이 시작된 주문은 취소할 수 없습니다'],
      ['shipped', 'paid', '되돌릴 수 없습니다'],
      ['delivered', 'cancelled', '배송 완료된 주문은'],
      ['cancelled', 'paid', '취소된 주문은'],
      ['paid', 'paid', '이미 같은 상태'],
    ] as const
    for (const [from, to, reason] of cases) {
      const result = checkOrderStatusChange(from, to)
      expect(result.allowed, `${from} → ${to}`).toBe(false)
      if (!result.allowed) expect(result.reason).toContain(reason)
    }
  })

  it('모든 상태 조합에 대해 불가 사유가 비어 있지 않다', () => {
    for (const from of ORDER_STATUSES) {
      for (const to of ORDER_STATUSES) {
        const result = checkOrderStatusChange(from, to)
        if (!result.allowed) expect(result.reason.length).toBeGreaterThan(5)
      }
    }
  })

  it('changeOrderStatus는 새 객체를 만들고 이력을 남긴다', () => {
    const next = changeOrderStatus(baseOrder, 'paid', { at: '2026-12-01T02:00:00.000Z', note: '  입금 확인 ' })
    expect(next).not.toBe(baseOrder)
    expect(baseOrder.status).toBe('pending')
    expect(next.status).toBe('paid')
    expect(next.history).toEqual([{ at: '2026-12-01T02:00:00.000Z', from: 'pending', to: 'paid', note: '입금 확인' }])
  })

  it('changeOrderStatus는 허용되지 않는 변경에서 예외를 던진다', () => {
    expect(() => changeOrderStatus(baseOrder, 'delivered')).toThrow(OrderStatusChangeError)
  })
})

describe('주문 목록 조회', () => {
  const now = new Date('2026-12-14T03:00:00.000Z')
  const orders = createMockOrders(now)

  it('목업은 같은 기준 시각이면 같은 결과를 만든다', () => {
    expect(createMockOrders(now)).toEqual(orders)
    expect(new Set(orders.map((o) => o.id)).size).toBe(orders.length)
  })

  it('목업의 상태 이력은 모두 허용된 변경으로만 이어진다', () => {
    for (const order of orders) {
      const history = order.history ?? []
      expect(history[0]?.from).toBeNull()
      for (const h of history.slice(1)) {
        expect(checkOrderStatusChange(h.from!, h.to).allowed, `${order.id} ${h.from}→${h.to}`).toBe(true)
      }
      expect(history.at(-1)?.to).toBe(order.status)
    }
  })

  it('상태 필터와 상태별 건수가 일치한다', () => {
    const all = queryOrders(orders, defaultOrderListQuery)
    expect(all.statusCounts.all).toBe(orders.length)
    const paid = queryOrders(orders, { ...defaultOrderListQuery, status: 'paid' })
    expect(paid.filteredTotal).toBe(all.statusCounts.paid)
    expect(paid.rows.every((o) => o.status === 'paid')).toBe(true)
  })

  it('검색어는 주문번호·고객·상품명에 적용된다', () => {
    const target = orders[5]!
    expect(queryOrders(orders, { ...defaultOrderListQuery, keyword: target.id }).rows.map((o) => o.id)).toEqual([target.id])
    const byProduct = queryOrders(orders, { ...defaultOrderListQuery, keyword: '무선 마우스', pageSize: 500 })
    expect(byProduct.rows.every((o) => o.items.some((i) => i.name.includes('무선 마우스')))).toBe(true)
  })

  it('기간 필터는 설정된 시간대의 날짜 기준으로 양 끝을 포함한다', () => {
    const sample: Order[] = [
      { ...baseOrder, id: 'A', orderedAt: '2026-12-09T15:30:00.000Z' }, // KST 12-10 00:30
      { ...baseOrder, id: 'B', orderedAt: '2026-12-10T14:59:00.000Z' }, // KST 12-10 23:59
      { ...baseOrder, id: 'C', orderedAt: '2026-12-10T15:00:00.000Z' }, // KST 12-11 00:00
    ]
    const result = queryOrders(sample, { ...defaultOrderListQuery, dateFrom: '2026-12-10', dateTo: '2026-12-10' })
    expect(result.rows.map((o) => o.id).sort()).toEqual(['A', 'B'])
  })

  it('정렬과 페이지 범위 보정', () => {
    const byAmount = queryOrders(orders, { ...defaultOrderListQuery, sort: { key: 'totalAmount', direction: 'asc' } })
    const amounts = byAmount.rows.map((o) => o.totalAmount)
    expect(amounts).toEqual([...amounts].sort((a, b) => a - b))
    const overflow = queryOrders(orders, { ...defaultOrderListQuery, page: 999 })
    expect(overflow.page).toBe(Math.ceil(orders.length / defaultOrderListQuery.pageSize))
    expect(overflow.rows.length).toBeGreaterThan(0)
  })
})
