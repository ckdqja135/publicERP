/** 구매 요청 상태: 작성 중 → 승인 대기 → 승인 또는 반려 (반려되면 다시 작성할 수 있다) */
export type PurchaseStatus = 'draft' | 'submitted' | 'approved' | 'rejected'

export interface PurchaseLine {
  id: string
  name: string
  spec?: string
  quantity: number
  /** 원 단위 예상 단가 */
  unitPrice: number
}

export type PurchaseEventType = 'created' | 'updated' | 'submitted' | 'approved' | 'rejected' | 'reopened'

/** 처리 이력 한 건 */
export interface PurchaseEvent {
  id: string
  type: PurchaseEventType
  /** ISO 8601 */
  at: string
  /** 처리한 사람 (표시용 이름) */
  actor: string
  comment?: string
}

export interface PurchaseRequest {
  /** 요청 번호 */
  id: string
  title: string
  department: string
  requester: string
  /** 필요일 'YYYY-MM-DD' */
  neededBy: string
  vendor?: string
  reason: string
  lines: PurchaseLine[]
  status: PurchaseStatus
  createdAt: string
  updatedAt: string
  history: PurchaseEvent[]
}

/** 등록·수정 폼이 넘기는 값 */
export interface PurchaseDraft {
  title: string
  department: string
  requester: string
  neededBy: string
  vendor: string
  reason: string
  lines: PurchaseLine[]
}

/** 상세 화면에서 일어나는 처리 */
export type PurchaseAction =
  | { type: 'submit' }
  | { type: 'approve'; comment?: string }
  | { type: 'reject'; comment: string }
  | { type: 'reopen' }
