import { describe, expect, it } from 'vitest'
import { createMockInventory } from './mockInventory'
import { defaultStockListQuery, queryStock, stockRatio } from './query'
import { applyStockMovement, countStockLevels, getStockLevel, validateMovement } from './stock'
import type { StockItem } from './types'

const item: StockItem = {
  sku: 'T-1',
  name: '테스트 품목',
  category: '사무용품',
  location: 'A-01-01',
  unit: 'EA',
  quantity: 12,
  safetyStock: 10,
  updatedAt: '2026-12-01T00:00:00.000Z',
}

describe('입출고 검증', () => {
  it('0 이하·소수·빈 값·초과 출고를 막는다', () => {
    expect(validateMovement(item, { type: 'in', quantity: 0, reason: '구매 입고' }).quantity).toContain('0 이하')
    expect(validateMovement(item, { type: 'out', quantity: -3, reason: '판매 출고' }).quantity).toContain('0 이하')
    expect(validateMovement(item, { type: 'in', quantity: 1.5, reason: '구매 입고' }).quantity).toContain('정수')
    expect(validateMovement(item, { type: 'in', quantity: Number.NaN, reason: '구매 입고' }).quantity).toContain('입력')
    expect(validateMovement(item, { type: 'out', quantity: 13, reason: '판매 출고' }).quantity).toContain('현재 재고(12 EA)')
    expect(validateMovement(item, { type: 'out', quantity: 12, reason: '판매 출고' })).toEqual({})
    expect(validateMovement(item, { type: 'in', quantity: 5, reason: ' ' }).reason).toBeDefined()
  })

  it('출고는 수량을 줄이고 잔량을 이력에 남긴다', () => {
    const r = applyStockMovement(item, { sku: 'T-1', type: 'out', quantity: 5, reason: '판매 출고', memo: ' 주문 ' }, { id: 'MV-1', at: '2026-12-02T00:00:00.000Z' })
    expect(r.item.quantity).toBe(7)
    expect(r.item.updatedAt).toBe('2026-12-02T00:00:00.000Z')
    expect(r.movement).toEqual({
      id: 'MV-1',
      sku: 'T-1',
      type: 'out',
      quantity: 5,
      balanceAfter: 7,
      reason: '판매 출고',
      memo: '주문',
      at: '2026-12-02T00:00:00.000Z',
    })
    expect(getStockLevel(r.item)).toBe('low')
    expect(item.quantity).toBe(12)
  })

  it('잘못된 입력이면 예외를 던진다', () => {
    expect(() => applyStockMovement(item, { sku: 'T-1', type: 'out', quantity: 99, reason: '판매 출고' }, { id: 'x' })).toThrow()
  })
})

describe('재고 목업과 조회', () => {
  const now = new Date('2026-12-14T03:00:00.000Z')
  const { items, movements } = createMockInventory(now)

  it('품목마다 가장 최근 이력의 잔량이 현재 수량과 같고, 잔량은 음수가 되지 않는다', () => {
    for (const i of items) {
      const own = movements.filter((m) => m.sku === i.sku)
      expect(own.length).toBeGreaterThan(0)
      expect(own[0]!.balanceAfter, i.sku).toBe(i.quantity)
      for (const m of own) expect(m.balanceAfter).toBeGreaterThanOrEqual(0)
    }
  })

  it('부족·품절 품목이 있고, 기본 정렬은 재고율이 낮은 순이다', () => {
    const levels = countStockLevels(items)
    expect(levels.low).toBeGreaterThan(0)
    expect(levels.out).toBeGreaterThan(0)
    const { rows } = queryStock(items, defaultStockListQuery)
    const ratios = rows.map(stockRatio)
    expect(ratios).toEqual([...ratios].sort((a, b) => a - b))
    expect(getStockLevel(rows[0]!)).toBe('out')
  })

  it('안전재고 미만 필터는 부족+품절만 보여준다', () => {
    const levels = countStockLevels(items)
    const r = queryStock(items, { ...defaultStockListQuery, level: 'below', pageSize: 100 })
    expect(r.filteredTotal).toBe(levels.low + levels.out)
    expect(r.rows.every((i) => getStockLevel(i) !== 'ok')).toBe(true)
  })
})
