/**
 * 갤러리 데모의 데이터 연결부.
 * - 목업 데이터를 만들고, 변경을 템플릿의 순수 함수로 계산하고, 브라우저 localStorage에 저장한다.
 * - 템플릿 화면은 이 파일을 모른다. App이 여기서 꺼낸 데이터와 함수를 화면 props로 넘긴다.
 * - 실제 API로 바꾼다면 이 파일 대신 서버 호출로 같은 props를 채우면 된다 (README 참고).
 */
import { createMockInventory } from '../templates/inventory/mockInventory'
import {
  addCard,
  addColumn,
  BoardError,
  defaultColumns,
  hasDraftErrors as hasCardErrors,
  moveCard,
  moveColumn,
  nextCardId,
  removeCard,
  removeColumn,
  renameColumn,
  updateCard,
  validateCardDraft,
} from '../templates/kanban/board'
import { createMockBoard } from '../templates/kanban/mockBoard'
import type { BoardColumn, CardDraft, CardMove, KanbanCard } from '../templates/kanban/types'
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
import { createMockSchedule } from '../templates/schedule/mockSchedule'
import {
  createTask,
  hasDraftErrors as hasTaskErrors,
  nextTaskId,
  removeTask,
  ScheduleError,
  updateTask,
  validateTaskDraft,
} from '../templates/schedule/schedule'
import type { ScheduleTask, TaskDraft } from '../templates/schedule/types'
import { toDateKey } from '../ui-kit/locale'

export const DEMO_STORAGE_KEY = 'modu-erp:demo-data:v1'
const DATA_VERSION = 1

export interface DemoData {
  version: typeof DATA_VERSION
  orders: Order[]
  stockItems: StockItem[]
  stockMovements: StockMovement[]
  purchases: PurchaseRequest[]
  /** 일정(간트 차트) 작업 */
  tasks: ScheduleTask[]
  /** 칸반 보드 카드 */
  cards: KanbanCard[]
  /** 칸반 보드 열 (열 추가로 늘어난다) */
  boardColumns: BoardColumn[]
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
    tasks: createMockSchedule(now),
    cards: createMockBoard(now),
    boardColumns: defaultColumns,
  }
}

/** 일정 작업·보드 카드·보드 열이 없던 때 저장한 값도 받는다 (읽을 때 목업으로 채운다). */
type StoredDemoData = Omit<DemoData, 'tasks' | 'cards' | 'boardColumns'> & { tasks?: ScheduleTask[]; cards?: KanbanCard[]; boardColumns?: BoardColumn[] }

function isStoredDemoData(value: unknown): value is StoredDemoData {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    v.version === DATA_VERSION &&
    Array.isArray(v.orders) &&
    Array.isArray(v.stockItems) &&
    Array.isArray(v.stockMovements) &&
    Array.isArray(v.purchases) &&
    (v.tasks === undefined || Array.isArray(v.tasks)) &&
    (v.cards === undefined || Array.isArray(v.cards)) &&
    (v.boardColumns === undefined || Array.isArray(v.boardColumns))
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
        if (isStoredDemoData(parsed)) {
          const data = {
            ...parsed,
            tasks: parsed.tasks ?? createMockSchedule(now()),
            cards: parsed.cards ?? createMockBoard(now()),
            boardColumns: parsed.boardColumns ?? defaultColumns,
          }
          return { data, modified: true, persistFailed: false }
        }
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

    /** 새 작업을 만들고 번호를 돌려준다. */
    createTask(draft: TaskDraft): string {
      const tasks = state.data.tasks
      if (hasTaskErrors(validateTaskDraft(draft, { tasks }))) throw new ScheduleError('입력 내용을 확인해 주세요.')
      const task = createTask(draft, { id: nextTaskId(tasks), at: now().toISOString() })
      commit({ ...state.data, tasks: [...tasks, task] })
      return task.id
    },

    /** 작업 수정. 끌어서 날짜만 바꿀 때는 start·end만 넘어온다. */
    updateTask(id: string, changes: Partial<TaskDraft>) {
      const tasks = state.data.tasks
      const task = tasks.find((t) => t.id === id)
      if (!task) throw new ScheduleError('작업을 찾을 수 없습니다.')
      const updated = updateTask(task, changes, { at: now().toISOString() })
      if (hasTaskErrors(validateTaskDraft(updated, { tasks, id }))) throw new ScheduleError('입력 내용을 확인해 주세요.')
      commit({ ...state.data, tasks: tasks.map((t) => (t.id === id ? updated : t)) })
    },

    deleteTask(id: string) {
      if (!state.data.tasks.some((t) => t.id === id)) throw new ScheduleError('작업을 찾을 수 없습니다.')
      commit({ ...state.data, tasks: removeTask(state.data.tasks, id) })
    },

    /** 새 카드를 그 열 맨 끝에 만들고 번호를 돌려준다. */
    createCard(draft: CardDraft): string {
      const cards = state.data.cards
      if (hasCardErrors(validateCardDraft(draft, state.data.boardColumns))) throw new BoardError('입력 내용을 확인해 주세요.')
      const id = nextCardId(cards)
      commit({ ...state.data, cards: addCard(cards, draft, { id, at: now().toISOString() }) })
      return id
    },

    updateCard(id: string, changes: Partial<CardDraft>) {
      const next = updateCard(state.data.cards, id, changes, { at: now().toISOString() })
      const card = next.find((c) => c.id === id)
      if (card && hasCardErrors(validateCardDraft(card, state.data.boardColumns))) throw new BoardError('입력 내용을 확인해 주세요.')
      commit({ ...state.data, cards: next })
    },

    /** 끌어서 옮기기: 열(상태)·순서, 줄로 나눠 볼 때는 담당자·우선순위도 바뀐다. */
    moveCard(id: string, move: CardMove) {
      if (!state.data.boardColumns.some((c) => c.id === move.status)) throw new BoardError('없는 열입니다.')
      const next = moveCard(state.data.cards, id, move, { at: now().toISOString() })
      // 담당자 줄에 놓아 담당자가 검수자와 같아지는 경우처럼 규칙에 어긋나면 저장하지 않는다.
      const card = next.find((c) => c.id === id)
      const problem = card ? Object.values(validateCardDraft(card, state.data.boardColumns))[0] : undefined
      if (problem) throw new BoardError(problem)
      commit({ ...state.data, cards: next })
    },

    /** 칸반 보드에 열을 추가한다 (완료 열 앞). */
    createColumn(title: string) {
      commit({ ...state.data, boardColumns: addColumn(state.data.boardColumns, title) })
    },

    renameColumn(id: string, title: string) {
      commit({ ...state.data, boardColumns: renameColumn(state.data.boardColumns, id, title) })
    },

    /** 열을 index번째 자리(0이 맨 왼쪽)로 옮긴다. */
    moveColumn(id: string, index: number) {
      commit({ ...state.data, boardColumns: moveColumn(state.data.boardColumns, id, index) })
    },

    /** 열을 지우고, 그 열의 카드는 moveTo 열 맨 끝으로 옮긴다. */
    deleteColumn(id: string, moveTo: string | null) {
      const next = removeColumn(state.data.boardColumns, state.data.cards, id, moveTo, { at: now().toISOString() })
      commit({ ...state.data, boardColumns: next.columns, cards: next.cards })
    },

    deleteCard(id: string) {
      if (!state.data.cards.some((c) => c.id === id)) throw new BoardError('카드를 찾을 수 없습니다.')
      commit({ ...state.data, cards: removeCard(state.data.cards, id) })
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
