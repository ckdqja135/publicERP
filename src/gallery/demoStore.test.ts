import { describe, expect, it } from 'vitest'
import { countStockLevels } from '../templates/inventory/stock'
import { countOrdersByStatus } from '../templates/orders/query'
import { createDemoStore, createSeedData, DEMO_STORAGE_KEY, type DemoStorage } from './demoStore'

function memoryStorage(initial: Record<string, string> = {}): DemoStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  }
}

const fixedNow = () => new Date('2026-12-14T03:00:00.000Z')

describe('데모 저장소', () => {
  it('저장된 값이 없으면 초기 목업으로 시작하고 저장소에 쓰지 않는다', () => {
    const storage = memoryStorage()
    const store = createDemoStore(storage, { now: fixedNow })
    expect(store.getState().modified).toBe(false)
    expect(store.getState().data).toEqual(createSeedData(fixedNow()))
    expect(storage.data.size).toBe(0)
  })

  it('주문 상태 변경이 저장되고, 새로 만든 저장소(새로고침)에서 복원된다', () => {
    const storage = memoryStorage()
    const store = createDemoStore(storage, { now: fixedNow })
    const target = store.getState().data.orders.find((o) => o.status === 'pending')!
    const before = countOrdersByStatus(store.getState().data.orders)

    store.changeOrderStatus(target.id, 'paid', '입금 확인')
    const after = countOrdersByStatus(store.getState().data.orders)
    expect(after.pending).toBe(before.pending - 1)
    expect(after.paid).toBe(before.paid + 1)

    const reloaded = createDemoStore(storage, { now: fixedNow })
    expect(reloaded.getState().modified).toBe(true)
    const restored = reloaded.getState().data.orders.find((o) => o.id === target.id)!
    expect(restored.status).toBe('paid')
    expect(restored.history?.at(-1)).toMatchObject({ from: 'pending', to: 'paid', note: '입금 확인' })
  })

  it('허용되지 않는 상태 변경은 저장하지 않는다', () => {
    const storage = memoryStorage()
    const store = createDemoStore(storage, { now: fixedNow })
    const delivered = store.getState().data.orders.find((o) => o.status === 'delivered')!
    expect(() => store.changeOrderStatus(delivered.id, 'cancelled', '')).toThrow('배송 완료된 주문은')
    expect(storage.data.size).toBe(0)
  })

  it('입고·출고는 수량과 이력을 함께 갱신하고, 초과 출고는 막는다', () => {
    const store = createDemoStore(memoryStorage(), { now: fixedNow })
    const item = store.getState().data.stockItems.find((i) => i.quantity > 0)!
    const movementCount = store.getState().data.stockMovements.length

    store.registerStockMovement({ sku: item.sku, type: 'in', quantity: 5, reason: '구매 입고' })
    let updated = store.getState().data.stockItems.find((i) => i.sku === item.sku)!
    expect(updated.quantity).toBe(item.quantity + 5)
    expect(store.getState().data.stockMovements[0]).toMatchObject({ sku: item.sku, type: 'in', quantity: 5, balanceAfter: item.quantity + 5 })
    expect(store.getState().data.stockMovements).toHaveLength(movementCount + 1)

    expect(() =>
      store.registerStockMovement({ sku: item.sku, type: 'out', quantity: updated.quantity + 1, reason: '판매 출고' }),
    ).toThrow('보다 많이 출고할 수 없습니다')
    expect(() => store.registerStockMovement({ sku: item.sku, type: 'in', quantity: 0, reason: '구매 입고' })).toThrow(
      '0 이하',
    )
    updated = store.getState().data.stockItems.find((i) => i.sku === item.sku)!
    expect(updated.quantity).toBe(item.quantity + 5)
    expect(store.getState().data.stockMovements).toHaveLength(movementCount + 1)
  })

  it('출고로 안전재고 아래로 내려가면 부족 건수가 늘어난다', () => {
    const store = createDemoStore(memoryStorage(), { now: fixedNow })
    const okItem = store.getState().data.stockItems.find((i) => i.quantity >= i.safetyStock && i.quantity > 1)!
    const before = countStockLevels(store.getState().data.stockItems)
    store.registerStockMovement({
      sku: okItem.sku,
      type: 'out',
      quantity: okItem.quantity - Math.max(1, okItem.safetyStock - 1),
      reason: '판매 출고',
    })
    const after = countStockLevels(store.getState().data.stockItems)
    expect(after.low + after.out).toBe(before.low + before.out + 1)
  })

  it('구매 요청: 작성 → 승인 요청 → 반려 → 다시 작성 → 승인 요청 → 승인', () => {
    const store = createDemoStore(memoryStorage(), { now: fixedNow })
    const id = store.savePurchase(
      {
        title: '테스트 구매',
        department: '개발팀',
        requester: '데모 사용자',
        neededBy: '2026-12-20',
        vendor: '',
        reason: '테스트',
        lines: [{ id: 'tmp', name: '키보드', quantity: 2, unitPrice: 10000 }],
      },
      { submit: false },
    )
    const get = () => store.getState().data.purchases.find((p) => p.id === id)!
    expect(id).toMatch(/^PR-2612-\d{3}$/)
    expect(get().status).toBe('draft')

    store.applyPurchaseAction(id, { type: 'submit' })
    expect(get().status).toBe('submitted')
    expect(() => store.applyPurchaseAction(id, { type: 'reject', comment: '  ' })).toThrow('반려 사유')
    store.applyPurchaseAction(id, { type: 'reject', comment: '견적 비교 필요' })
    expect(get().status).toBe('rejected')
    store.applyPurchaseAction(id, { type: 'reopen' })
    store.applyPurchaseAction(id, { type: 'submit' })
    store.applyPurchaseAction(id, { type: 'approve' })
    expect(get().status).toBe('approved')
    expect(get().history.map((e) => e.type)).toEqual(['created', 'submitted', 'rejected', 'reopened', 'submitted', 'approved'])
    expect(get().history.find((e) => e.type === 'rejected')).toMatchObject({ comment: '견적 비교 필요' })
    expect(() => store.applyPurchaseAction(id, { type: 'reject', comment: '늦은 반려' })).toThrow('승인 대기 중인 요청만')
  })

  it('입력이 잘못된 구매 요청은 저장하지 않는다', () => {
    const store = createDemoStore(memoryStorage(), { now: fixedNow })
    const count = store.getState().data.purchases.length
    expect(() =>
      store.savePurchase(
        { title: '', department: '', requester: '', neededBy: '2026-12-01', vendor: '', reason: '', lines: [] },
        { submit: true },
      ),
    ).toThrow()
    expect(store.getState().data.purchases).toHaveLength(count)
  })

  it('초기화하면 저장된 값을 지우고 원래 목업으로 돌아간다', () => {
    const storage = memoryStorage()
    const store = createDemoStore(storage, { now: fixedNow })
    const pending = store.getState().data.orders.find((o) => o.status === 'pending')!
    store.changeOrderStatus(pending.id, 'paid', '')
    expect(storage.data.has(DEMO_STORAGE_KEY)).toBe(true)

    store.reset()
    expect(storage.data.has(DEMO_STORAGE_KEY)).toBe(false)
    expect(store.getState().modified).toBe(false)
    expect(store.getState().data).toEqual(createSeedData(fixedNow()))
  })

  it('저장된 값이 손상되었거나 버전이 다르면 초기 목업으로 시작한다', () => {
    for (const raw of ['{not json', JSON.stringify({ version: 999 })]) {
      const store = createDemoStore(memoryStorage({ [DEMO_STORAGE_KEY]: raw }), { now: fixedNow })
      expect(store.getState().modified).toBe(false)
      expect(store.getState().data.orders.length).toBeGreaterThan(0)
    }
  })

  it('저장소에 쓸 수 없으면 화면 상태는 바꾸되 저장 실패를 알린다', () => {
    const storage = memoryStorage()
    storage.setItem = () => {
      throw new Error('QuotaExceeded')
    }
    const store = createDemoStore(storage, { now: fixedNow })
    const pending = store.getState().data.orders.find((o) => o.status === 'pending')!
    store.changeOrderStatus(pending.id, 'paid', '')
    expect(store.getState().persistFailed).toBe(true)
    expect(store.getState().data.orders.find((o) => o.id === pending.id)?.status).toBe('paid')
  })
})
