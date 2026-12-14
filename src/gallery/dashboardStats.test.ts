import { describe, expect, it } from 'vitest'
import type { Order } from '../templates/orders/types'
import { departments } from '../templates/purchases/workflow'
import { budgetUsage, dailySales, DEMO_MONTHLY_BUDGET, recentActivity, recentTime, salesAxis } from './dashboardStats'
import { createDemoStore, createSeedData } from './demoStore'

// 한국 시간 2026-12-14 12:00
const now = new Date('2026-12-14T03:00:00.000Z')

function order(orderedAt: string, totalAmount: number, status: Order['status']): Order {
  return { id: orderedAt, orderedAt, customerName: '고객', channel: '자사몰', items: [], totalAmount, status }
}

describe('대시보드 계산', () => {
  it('일별 매출은 오늘까지 14일을 채우고, 결제 대기·취소 주문은 빼고 한국 날짜로 묶는다', () => {
    const sales = dailySales(
      [
        order('2026-12-14T01:00:00.000Z', 1000, 'paid'),
        order('2026-12-13T16:00:00.000Z', 2000, 'delivered'), // 한국 시간 12-14 01:00
        order('2026-12-13T02:00:00.000Z', 500, 'shipped'),
        order('2026-12-14T02:00:00.000Z', 9000, 'pending'),
        order('2026-12-14T02:00:00.000Z', 9000, 'cancelled'),
        order('2026-11-01T02:00:00.000Z', 9000, 'delivered'), // 14일보다 오래됨
      ],
      now,
    )
    expect(sales).toHaveLength(14)
    expect(sales[0]?.dateKey).toBe('2026-12-01')
    expect(sales.at(-1)).toEqual({ dateKey: '2026-12-14', amount: 3000 })
    expect(sales.at(-2)).toEqual({ dateKey: '2026-12-13', amount: 500 })
    expect(sales.reduce((s, d) => s + d.amount, 0)).toBe(3500)
  })

  it('세로축 눈금은 최댓값을 담는 1·2·2.5·5 단위로 나눈다', () => {
    expect(salesAxis(7_387_160)).toEqual([0, 2_000_000, 4_000_000, 6_000_000, 8_000_000])
    expect(salesAxis(90_000)).toEqual([0, 25_000, 50_000, 75_000, 100_000])
    expect(salesAxis(0)).toEqual([0, 10_000, 20_000, 30_000, 40_000])
  })

  it('예산은 구매 요청 폼의 모든 부서에 있다', () => {
    expect(Object.keys(DEMO_MONTHLY_BUDGET).sort()).toEqual([...departments].sort())
  })

  it('예산 집행은 최근 30일 안에 승인된 금액만 세고, 승인 대기 금액은 따로 센다', () => {
    const store = createDemoStore(null, { now: () => now })
    const data = store.getState().data
    const devBefore = budgetUsage(data.purchases, now).find((b) => b.department === '개발팀')!
    // 시드: 승인된 테스트 기기 939,600원, 승인 대기 중인 주변기기 999,900원
    expect(devBefore.approved).toBe(939_600)
    expect(devBefore.waiting).toBe(999_900)

    const waiting = data.purchases.find((p) => p.department === '개발팀' && p.status === 'submitted')!
    store.applyPurchaseAction(waiting.id, { type: 'approve' })
    const devAfter = budgetUsage(store.getState().data.purchases, now).find((b) => b.department === '개발팀')!
    expect(devAfter.approved).toBe(939_600 + 999_900)
    expect(devAfter.waiting).toBe(0)

    // 31일 뒤에는 지금 승인한 금액이 빠진다.
    const later = new Date(now.getTime() + 31 * 86_400_000)
    expect(budgetUsage(store.getState().data.purchases, later).find((b) => b.department === '개발팀')!.approved).toBe(0)
  })

  it('최근 활동은 영역별 최근 2건을 최신순으로 합치고, 방금 한 처리가 맨 위에 온다', () => {
    const activity = recentActivity(createSeedData(now))
    for (const area of ['주문', '재고', '구매 요청'] as const) {
      expect(activity.filter((a) => a.area === area)).toHaveLength(2)
    }
    expect(activity.map((a) => a.at)).toEqual(activity.map((a) => a.at).sort().reverse())

    const store = createDemoStore(null, { now: () => now })
    const item = store.getState().data.stockItems.find((i) => i.quantity > 0)!
    store.registerStockMovement({ sku: item.sku, type: 'out', quantity: item.quantity, reason: '판매 출고' })
    const first = recentActivity(store.getState().data)[0]!
    expect(first.area).toBe('재고')
    expect(first.label).toBe(`${item.name} 출고 ${item.quantity}${item.unit} → 품절로 전환`)
    expect(first.tone).toBe('danger')
  })

  it('최근 시각은 오늘·어제를 낱말로 쓴다', () => {
    expect(recentTime('2026-12-14T01:05:00.000Z', now)).toEqual({ day: '오늘', time: '10:05' })
    expect(recentTime('2026-12-13T14:59:00.000Z', now)).toEqual({ day: '어제', time: '23:59' })
    expect(recentTime('2026-12-11T00:00:00.000Z', now)).toEqual({ day: '12. 11.', time: '09:00' })
  })
})
