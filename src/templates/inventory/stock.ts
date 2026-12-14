import type { StatusTone } from '../../ui-kit/StatusBadge'
import type { MovementInput, MovementType, StockItem, StockMovement } from './types'

export type StockLevel = 'out' | 'low' | 'ok'

export const stockLevelMeta: Record<StockLevel, { label: string; tone: StatusTone }> = {
  out: { label: '품절', tone: 'danger' },
  low: { label: '부족', tone: 'warning' },
  ok: { label: '정상', tone: 'success' },
}

export const movementTypeMeta: Record<MovementType, { label: string; tone: StatusTone }> = {
  in: { label: '입고', tone: 'info' },
  out: { label: '출고', tone: 'progress' },
}

/** 등록 폼에서 고르는 사유. 회사 규칙에 맞게 바꿔 쓴다. */
export const movementReasons: Record<MovementType, string[]> = {
  in: ['구매 입고', '반품 입고', '재고 조정(증가)'],
  out: ['판매 출고', '사내 사용', '불량 폐기', '재고 조정(감소)'],
}

export function getStockLevel(item: Pick<StockItem, 'quantity' | 'safetyStock'>): StockLevel {
  if (item.quantity <= 0) return 'out'
  if (item.quantity < item.safetyStock) return 'low'
  return 'ok'
}

export function countStockLevels(items: StockItem[]): Record<StockLevel, number> {
  const counts: Record<StockLevel, number> = { out: 0, low: 0, ok: 0 }
  for (const item of items) counts[getStockLevel(item)] += 1
  return counts
}

/** 보관 구역 = 위치 코드의 첫 '-' 앞부분 */
export function getZone(location: string) {
  return location.split('-')[0] ?? location
}

export interface MovementErrors {
  quantity?: string
  reason?: string
}

/** 입출고 입력값 검증. 화면과 저장 로직이 같은 규칙을 쓴다. */
export function validateMovement(item: StockItem, input: Omit<MovementInput, 'sku'>): MovementErrors {
  const errors: MovementErrors = {}
  if (Number.isNaN(input.quantity)) {
    errors.quantity = '수량을 입력하세요.'
  } else if (input.quantity <= 0) {
    errors.quantity = '0 이하의 수량은 등록할 수 없습니다.'
  } else if (!Number.isInteger(input.quantity)) {
    errors.quantity = '수량은 정수로 입력하세요.'
  } else if (input.type === 'out' && input.quantity > item.quantity) {
    errors.quantity = `현재 재고(${item.quantity} ${item.unit})보다 많이 출고할 수 없습니다.`
  }
  if (!input.reason.trim()) errors.reason = '사유를 선택하세요.'
  return errors
}

export class StockMovementError extends Error {}

/**
 * 입출고를 반영한 새 품목과 이력 한 건을 돌려준다 (원본은 바꾸지 않는다).
 * 검증에 실패하면 StockMovementError를 던진다.
 */
export function applyStockMovement(
  item: StockItem,
  input: MovementInput,
  meta: { id: string; at?: string },
): { item: StockItem; movement: StockMovement } {
  const errors = validateMovement(item, input)
  const firstError = errors.quantity ?? errors.reason
  if (firstError) throw new StockMovementError(firstError)
  const at = meta.at ?? new Date().toISOString()
  const quantity = item.quantity + (input.type === 'in' ? input.quantity : -input.quantity)
  const memo = input.memo?.trim()
  return {
    item: { ...item, quantity, updatedAt: at },
    movement: {
      id: meta.id,
      sku: item.sku,
      type: input.type,
      quantity: input.quantity,
      balanceAfter: quantity,
      reason: input.reason,
      ...(memo ? { memo } : {}),
      at,
    },
  }
}
