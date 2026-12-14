/**
 * 갤러리 데모의 데이터 연결부.
 * - 목업 데이터를 만들고, 변경을 템플릿의 순수 함수로 계산하고, 브라우저 localStorage에 저장한다.
 * - 템플릿 화면은 이 파일을 모른다. App이 여기서 꺼낸 데이터와 함수를 화면 props로 넘긴다.
 * - 실제 API로 바꾼다면 이 파일 대신 서버 호출로 같은 props를 채우면 된다 (README 참고).
 */
import { createMockInventory } from '../templates/inventory/mockInventory'
import { applyStockMovement, StockMovementError } from '../templates/inventory/stock'
import type { MovementInput, StockItem, StockMovement } from '../templates/inventory/types'
import { createMockOrders } from '../templates/orders/mockOrders'
import { changeOrderStatus } from '../templates/orders/status'
import type { Order, OrderStatus } from '../templates/orders/types'
import { createMockPurchases } from '../templates/purchases/mockPurchases'
import type { PurchaseAction, PurchaseDraft, PurchaseRequest } from '../templates/purchases/types'
import {
  applyPurchaseAction,
  createPurchaseRequest,
  hasDraftErrors,
  nextPurchaseId,
  PurchaseActionError,
  updatePurchaseRequest,
  validatePurchaseDraft,
} from '../templates/purchases/workflow'
import { toDateKey } from '../ui-kit/locale'

export const DEMO_STORAGE_KEY = 'modu-erp:demo-data:v1'
const DATA_VERSION = 1

export interface DemoData {
  version: typeof DATA_VERSION
  orders: Order[]
  stockItems: StockItem[]
  stockMovements: StockMovement[]
  purchases: PurchaseRequest[]
}

export interface DemoState {
  data: DemoData
  /** 초기 목업에서 바뀐 적이 있는지 (localStorage에 저장된 값을 쓰는 중인지) */
  modified: boolean
  /** 브라우저 저장소에 쓰지 못했는지 (시크릿 모드 등) */
  persistFailed: boolean
}

export type DemoStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** 데모에서 처리한 사람으로 표시할 이름 */
export const DEMO_REQUESTER = '데모 사용자'
export const DEMO_APPROVER = '데모 승인자 (시뮬레이션)'

export function createSeedData(now: Date): DemoData {
  const inventory = createMockInventory(now)
  return {
    version: DATA_VERSION,
    orders: createMockOrders(now),
    stockItems: inventory.items,
    stockMovements: inventory.movements,
    purchases: createMockPurchases(now),
  }
}

function isDemoData(value: unknown): value is DemoData {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    v.version === DATA_VERSION &&
    Array.isArray(v.orders) &&
    Array.isArray(v.stockItems) &&
    Array.isArray(v.stockMovements) &&
    Array.isArray(v.purchases)
  )
}

export function createDemoStore(storage: DemoStorage | null, options: { now?: () => Date } = {}) {
  const now = options.now ?? (() => new Date())
  const listeners = new Set<() => void>()

  function load(): DemoState {
    try {
      const raw = storage?.getItem(DEMO_STORAGE_KEY)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        if (isDemoData(parsed)) return { data: parsed, modified: true, persistFailed: false }
      }
    } catch {
      // 손상된 값이면 초기 목업으로 시작한다.
    }
    return { data: createSeedData(now()), modified: false, persistFailed: false }
  }

  let state = load()

  function commit(data: DemoData) {
    let persistFailed = false
    try {
      storage?.setItem(DEMO_STORAGE_KEY, JSON.stringify(data))
    } catch {
      persistFailed = true
    }
    state = { data, modified: true, persistFailed: persistFailed || storage === null }
    listeners.forEach((l) => l())
  }

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },

    changeOrderStatus(orderId: string, next: OrderStatus, note: string) {
      const order = state.data.orders.find((o) => o.id === orderId)
      if (!order) throw new Error('주문을 찾을 수 없습니다.')
      const updated = changeOrderStatus(order, next, { at: now().toISOString(), note })
      commit({ ...state.data, orders: state.data.orders.map((o) => (o.id === orderId ? updated : o)) })
    },

    registerStockMovement(input: MovementInput): StockMovement {
      const item = state.data.stockItems.find((i) => i.sku === input.sku)
      if (!item) throw new StockMovementError('품목을 찾을 수 없습니다.')
      const id = `MV-${String(state.data.stockMovements.length + 1).padStart(5, '0')}`
      const result = applyStockMovement(item, input, { id, at: now().toISOString() })
      commit({
        ...state.data,
        stockItems: state.data.stockItems.map((i) => (i.sku === item.sku ? result.item : i)),
        stockMovements: [result.movement, ...state.data.stockMovements],
      })
      return result.movement
    },

    /** 새 요청이면 id 없이, 수정이면 id와 함께 부른다. submit이면 저장 후 바로 승인 요청한다. 요청 번호를 돌려준다. */
    savePurchase(draft: PurchaseDraft, options: { id?: string; submit: boolean }): string {
      const at = now().toISOString()
      if (hasDraftErrors(validatePurchaseDraft(draft, toDateKey(at)))) {
        throw new PurchaseActionError('입력 내용을 확인해 주세요.')
      }
      let request: PurchaseRequest
      if (options.id) {
        const existing = state.data.purchases.find((p) => p.id === options.id)
        if (!existing) throw new PurchaseActionError('구매 요청을 찾을 수 없습니다.')
        request = updatePurchaseRequest(existing, draft, { actor: draft.requester, at })
      } else {
        request = createPurchaseRequest(draft, {
          id: nextPurchaseId(state.data.purchases, toDateKey(at)),
          actor: draft.requester,
          at,
        })
      }
      if (options.submit) request = applyPurchaseAction(request, { type: 'submit' }, { actor: request.requester, at })
      const others = state.data.purchases.filter((p) => p.id !== request.id)
      commit({ ...state.data, purchases: [request, ...others] })
      return request.id
    },

    applyPurchaseAction(id: string, action: PurchaseAction) {
      const request = state.data.purchases.find((p) => p.id === id)
      if (!request) throw new PurchaseActionError('구매 요청을 찾을 수 없습니다.')
      // 승인·반려는 데모용 시뮬레이션: 권한 확인 없이 '데모 승인자' 이름으로 기록한다.
      const actor = action.type === 'approve' || action.type === 'reject' ? DEMO_APPROVER : request.requester
      const updated = applyPurchaseAction(request, action, { actor, at: now().toISOString() })
      commit({ ...state.data, purchases: state.data.purchases.map((p) => (p.id === id ? updated : p)) })
    },

    /** 저장된 변경을 지우고 처음 목업 상태로 되돌린다. */
    reset() {
      try {
        storage?.removeItem(DEMO_STORAGE_KEY)
      } catch {
        // 지우지 못해도 화면 상태는 초기화한다.
      }
      state = { data: createSeedData(now()), modified: false, persistFailed: false }
      listeners.forEach((l) => l())
    },
  }
}

export type DemoStore = ReturnType<typeof createDemoStore>

/** 브라우저 저장소. 접근이 막힌 환경(일부 시크릿 모드 등)이면 null. */
export function getBrowserStorage(): DemoStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
