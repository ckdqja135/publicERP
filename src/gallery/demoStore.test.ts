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

  it('일정: 작업 추가 → 끌어서 날짜 변경 → 삭제가 저장되고 복원된다', () => {
    const storage = memoryStorage()
    const store = createDemoStore(storage, { now: fixedNow })
    const id = store.createTask({ title: '현장 점검', group: '오픈', status: 'todo', start: '2026-12-20', end: '2026-12-22', dependsOn: ['T-101'] })
    expect(id).toBe('T-505')
    store.updateTask(id, { start: '2026-12-21', end: '2026-12-23' })

    const reloaded = createDemoStore(storage, { now: fixedNow })
    expect(reloaded.getState().data.tasks.find((t) => t.id === id)).toMatchObject({ start: '2026-12-21', end: '2026-12-23', dependsOn: ['T-101'] })

    reloaded.deleteTask('T-101')
    const tasks = reloaded.getState().data.tasks
    expect(tasks.some((t) => t.id === 'T-101')).toBe(false)
    expect(tasks.some((t) => t.dependsOn.includes('T-101'))).toBe(false)
  })

  it('잘못된 일정 변경(순환 선행 작업, 잘못된 기간)은 저장하지 않는다', () => {
    const storage = memoryStorage()
    const store = createDemoStore(storage, { now: fixedNow })
    // T-102는 T-101을 선행으로 둔다. T-101이 T-102를 선행으로 삼으면 순환이다.
    expect(() => store.updateTask('T-101', { dependsOn: ['T-102'] })).toThrow('입력 내용을 확인해 주세요.')
    expect(() => store.updateTask('T-101', { start: '2026-12-20', end: '2026-12-10' })).toThrow('입력 내용을 확인해 주세요.')
    expect(() => store.updateTask('T-999', { title: '없음' })).toThrow('작업을 찾을 수 없습니다.')
    expect(storage.data.size).toBe(0)
  })

  it('일정·보드가 없던 때 저장한 값은 그대로 두고 일정·보드만 목업으로 채운다', () => {
    const { tasks: _tasks, cards: _cards, boardColumns: _columns, ...before } = createSeedData(fixedNow())
    const saved = { ...before, orders: before.orders.slice(0, 3) }
    const store = createDemoStore(memoryStorage({ [DEMO_STORAGE_KEY]: JSON.stringify(saved) }), { now: fixedNow })
    expect(store.getState().modified).toBe(true)
    expect(store.getState().data.orders).toHaveLength(3)
    expect(store.getState().data.tasks).toEqual(createSeedData(fixedNow()).tasks)
    expect(store.getState().data.cards).toEqual(createSeedData(fixedNow()).cards)
    expect(store.getState().data.boardColumns).toEqual(createSeedData(fixedNow()).boardColumns)
  })

  it('칸반 보드: 카드 추가 → 옮기기 → 수정 → 삭제가 저장되고 복원된다', () => {
    const storage = memoryStorage()
    const store = createDemoStore(storage, { now: fixedNow })
    const id = store.createCard({ title: '창고 동선 점검', status: 'todo', priority: 'high', labels: ['재고'], due: null })
    expect(id).toBe('OPS-130')
    store.moveCard(id, { status: 'review', beforeId: 'OPS-108', patch: { assignee: '김서연' } })

    const reloaded = createDemoStore(storage, { now: fixedNow })
    const review = reloaded.getState().data.cards.filter((c) => c.status === 'review').sort((a, b) => a.order - b.order)
    expect(review.map((c) => c.id)).toEqual([id, 'OPS-108', 'OPS-110', 'OPS-111'])
    expect(review[0]).toMatchObject({ assignee: '김서연', updatedAt: fixedNow().toISOString() })

    reloaded.updateCard(id, { title: '창고 동선 점검 (2차)', due: '2026-12-20' })
    expect(reloaded.getState().data.cards.find((c) => c.id === id)).toMatchObject({ title: '창고 동선 점검 (2차)', status: 'review', order: 0 })
    reloaded.deleteCard(id)
    expect(reloaded.getState().data.cards.some((c) => c.id === id)).toBe(false)
  })

  it('칸반 보드: 추가한 열은 저장되고 그 열로 카드를 옮길 수 있다', () => {
    const storage = memoryStorage()
    const store = createDemoStore(storage, { now: fixedNow })
    expect(() => store.moveCard('OPS-118', { status: 'col-1', beforeId: null })).toThrow('없는 열입니다.')
    store.createColumn('보류')
    store.moveCard('OPS-118', { status: 'col-1', beforeId: null })
    expect(() => store.createColumn('보류')).toThrow('같은 이름')

    const reloaded = createDemoStore(storage, { now: fixedNow })
    expect(reloaded.getState().data.boardColumns.map((c) => c.title)).toEqual(['할 일', '진행 중', '검토 중', '보류', '완료'])
    expect(reloaded.getState().data.cards.find((c) => c.id === 'OPS-118')?.status).toBe('col-1')
  })

  it('칸반 보드: 열 이름을 바꾸고, 지우는 열의 카드는 고른 열로 옮긴 뒤 저장한다', () => {
    const storage = memoryStorage()
    const store = createDemoStore(storage, { now: fixedNow })
    store.renameColumn('review', '검수 중')
    const reviewIds = store.getState().data.cards.filter((c) => c.status === 'review').map((c) => c.id)
    expect(() => store.deleteColumn('review', null)).toThrow('옮길 열')
    store.deleteColumn('review', 'in_progress')

    const reloaded = createDemoStore(storage, { now: fixedNow })
    const { boardColumns, cards } = reloaded.getState().data
    expect(boardColumns.map((c) => c.title)).toEqual(['할 일', '진행 중', '완료'])
    expect(cards.filter((c) => reviewIds.includes(c.id)).every((c) => c.status === 'in_progress')).toBe(true)
    expect(() => reloaded.renameColumn('todo', '완료')).toThrow('같은 이름')
  })

  it('칸반 보드: 열 순서를 바꾸면 저장되고, 카드는 그대로 제 열에 있다', () => {
    const storage = memoryStorage()
    const store = createDemoStore(storage, { now: fixedNow })
    const before = store.getState().data.cards
    store.moveColumn('done', 0)
    const reloaded = createDemoStore(storage, { now: fixedNow })
    expect(reloaded.getState().data.boardColumns.map((c) => c.id)).toEqual(['done', 'todo', 'in_progress', 'review'])
    expect(reloaded.getState().data.cards).toEqual(before)
    expect(() => reloaded.moveColumn('nope', 1)).toThrow('없는 열')
  })

  it('잘못된 카드 변경(빈 제목, 없는 열, 담당자와 같은 검수자, 없는 카드)은 저장하지 않는다', () => {
    const storage = memoryStorage()
    const store = createDemoStore(storage, { now: fixedNow })
    expect(() => store.createCard({ title: ' ', status: 'todo', priority: 'low', labels: [], due: null })).toThrow('입력 내용을 확인해 주세요.')
    expect(() => store.updateCard('OPS-118', { due: '2026-13-01' })).toThrow('입력 내용을 확인해 주세요.')
    expect(() => store.moveCard('OPS-118', { status: 'archived', beforeId: null })).toThrow('없는 열입니다.')
    // OPS-118의 검수자는 최지우: 최지우 줄에 놓거나 담당자를 최지우로 바꿀 수 없다.
    expect(() => store.moveCard('OPS-118', { status: 'todo', beforeId: null, patch: { assignee: '최지우' } })).toThrow('검수자는 담당자와 다른 사람')
    expect(() => store.updateCard('OPS-118', { assignee: '최지우' })).toThrow('입력 내용을 확인해 주세요.')
    expect(() => store.updateCard('OPS-999', { title: '없음' })).toThrow('카드를 찾을 수 없습니다.')
    expect(() => store.deleteCard('OPS-999')).toThrow('카드를 찾을 수 없습니다.')
    expect(storage.data.size).toBe(0)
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
