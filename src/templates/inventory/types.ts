/** 재고 품목. 내 시스템의 품목·재고 데이터를 이 모양으로 바꿔서 넘긴다. */
export interface StockItem {
  sku: string
  name: string
  category: string
  /** 보관 위치 코드. 첫 '-' 앞부분을 보관 구역으로 본다 (예: 'A-01-03' → 구역 A). */
  location: string
  /** 수량 단위 (EA, BOX 등) */
  unit: string
  /** 현재 수량 */
  quantity: number
  /** 안전재고. 현재 수량이 이보다 적으면 '부족'으로 표시한다. */
  safetyStock: number
  /** ISO 8601 마지막 변동 시각 */
  updatedAt: string
}

export type MovementType = 'in' | 'out'

/** 입고·출고 이력 한 건 */
export interface StockMovement {
  id: string
  sku: string
  type: MovementType
  /** 항상 양수. 방향은 type으로 구분한다. */
  quantity: number
  /** 이 변동 직후의 재고 수량 */
  balanceAfter: number
  reason: string
  memo?: string
  /** ISO 8601 */
  at: string
}

/** 입고·출고 등록 폼이 넘기는 값 */
export interface MovementInput {
  sku: string
  type: MovementType
  quantity: number
  reason: string
  memo?: string
}
