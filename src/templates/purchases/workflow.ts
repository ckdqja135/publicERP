import type { StatusTone } from '../../ui-kit/StatusBadge'
import type {
  PurchaseAction,
  PurchaseDraft,
  PurchaseEvent,
  PurchaseEventType,
  PurchaseLine,
  PurchaseRequest,
  PurchaseStatus,
} from './types'

export const PURCHASE_STATUSES: PurchaseStatus[] = ['draft', 'submitted', 'approved', 'rejected']

export const purchaseStatusMeta: Record<PurchaseStatus, { label: string; tone: StatusTone }> = {
  draft: { label: '작성 중', tone: 'neutral' },
  submitted: { label: '승인 대기', tone: 'warning' },
  approved: { label: '승인', tone: 'success' },
  rejected: { label: '반려', tone: 'danger' },
}

export const purchaseEventMeta: Record<PurchaseEventType, { label: string; tone: StatusTone }> = {
  created: { label: '작성', tone: 'neutral' },
  updated: { label: '수정', tone: 'neutral' },
  submitted: { label: '승인 요청', tone: 'info' },
  approved: { label: '승인', tone: 'success' },
  rejected: { label: '반려', tone: 'danger' },
  reopened: { label: '다시 작성', tone: 'neutral' },
}

/** 등록 폼의 부서 선택지. 회사 조직에 맞게 바꿔 쓴다. */
export const departments = ['경영지원팀', '영업팀', '물류팀', '개발팀', '마케팅팀']

export function purchaseTotal(lines: Pick<PurchaseLine, 'quantity' | 'unitPrice'>[]) {
  return lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0)
}

export function canEditPurchase(request: PurchaseRequest) {
  return request.status === 'draft'
}

/** 필요일이 이 날수 안으로 다가온 요청만 목록에 남은 날짜를 표시한다. */
export const NEEDED_BY_ALERT_DAYS = 7

export interface NeededByAlert {
  /** 필요일까지 남은 날수. 지났으면 음수. */
  days: number
  /** 'D-3', '오늘까지', '2일 지남' */
  label: string
  tone: 'danger' | 'warning' | 'neutral'
}

/**
 * 아직 처리 중인(작성 중·승인 대기) 요청의 필요일이 가까우면 남은 날짜를 알려준다.
 * 처리가 끝났거나(승인·반려) 필요일이 NEEDED_BY_ALERT_DAYS보다 멀면 null.
 * 날짜는 모두 'YYYY-MM-DD' 키로 비교한다.
 */
export function getNeededByAlert(request: Pick<PurchaseRequest, 'status' | 'neededBy'>, todayKey: string): NeededByAlert | null {
  if (request.status !== 'draft' && request.status !== 'submitted') return null
  const days = Math.round((Date.parse(request.neededBy) - Date.parse(todayKey)) / 86_400_000)
  if (Number.isNaN(days) || days > NEEDED_BY_ALERT_DAYS) return null
  if (days < 0) return { days, label: `${-days}일 지남`, tone: 'danger' }
  return { days, label: days === 0 ? '오늘까지' : `D-${days}`, tone: days <= 3 ? 'warning' : 'neutral' }
}

// ---------- 입력 검증 ----------

export interface LineErrors {
  name?: string
  quantity?: string
  unitPrice?: string
}

export interface PurchaseDraftErrors {
  title?: string
  department?: string
  requester?: string
  neededBy?: string
  reason?: string
  lines?: string
  lineErrors: Record<string, LineErrors>
}

export function countDraftErrors(errors: PurchaseDraftErrors) {
  const lineCount = Object.values(errors.lineErrors).reduce((n, e) => n + Object.keys(e).length, 0)
  const fieldCount = (['title', 'department', 'requester', 'neededBy', 'reason', 'lines'] as const).filter((k) => errors[k]).length
  return fieldCount + lineCount
}

/** today: 'YYYY-MM-DD'. 필요일이 오늘보다 앞서면 오류. */
export function validatePurchaseDraft(draft: PurchaseDraft, today: string): PurchaseDraftErrors {
  const errors: PurchaseDraftErrors = { lineErrors: {} }
  if (!draft.title.trim()) errors.title = '요청 제목을 입력하세요.'
  else if (draft.title.trim().length > 80) errors.title = '요청 제목은 80자 이내로 입력하세요.'
  if (!draft.department) errors.department = '요청 부서를 선택하세요.'
  if (!draft.requester.trim()) errors.requester = '요청자를 입력하세요.'
  if (!draft.neededBy) errors.neededBy = '필요일을 선택하세요.'
  else if (draft.neededBy < today) errors.neededBy = '필요일은 오늘 이후 날짜여야 합니다.'
  if (!draft.reason.trim()) errors.reason = '구매 사유를 입력하세요.'
  if (draft.lines.length === 0) errors.lines = '품목을 한 개 이상 추가하세요.'
  for (const line of draft.lines) {
    const e: LineErrors = {}
    if (!line.name.trim()) e.name = '품명을 입력하세요.'
    if (!Number.isInteger(line.quantity) || line.quantity < 1) e.quantity = '수량은 1 이상의 정수입니다.'
    if (!Number.isInteger(line.unitPrice) || line.unitPrice < 0) e.unitPrice = '단가는 0 이상의 정수입니다.'
    if (Object.keys(e).length > 0) errors.lineErrors[line.id] = e
  }
  return errors
}

export function hasDraftErrors(errors: PurchaseDraftErrors) {
  return countDraftErrors(errors) > 0
}

// ---------- 처리 흐름 ----------

export type ActionCheck = { allowed: true } | { allowed: false; reason: string }

export function checkPurchaseAction(request: PurchaseRequest, action: PurchaseAction): ActionCheck {
  switch (action.type) {
    case 'submit':
      return request.status === 'draft'
        ? { allowed: true }
        : { allowed: false, reason: '작성 중인 요청만 승인 요청할 수 있습니다.' }
    case 'approve':
    case 'reject':
      if (request.status !== 'submitted') {
        return { allowed: false, reason: '승인 대기 중인 요청만 승인·반려할 수 있습니다.' }
      }
      if (action.type === 'reject' && !action.comment.trim()) {
        return { allowed: false, reason: '반려 사유를 입력하세요.' }
      }
      return { allowed: true }
    case 'reopen':
      return request.status === 'rejected'
        ? { allowed: true }
        : { allowed: false, reason: '반려된 요청만 다시 작성할 수 있습니다.' }
  }
}

export class PurchaseActionError extends Error {}

const nextStatus: Record<PurchaseAction['type'], PurchaseStatus> = {
  submit: 'submitted',
  approve: 'approved',
  reject: 'rejected',
  reopen: 'draft',
}
const eventType: Record<PurchaseAction['type'], PurchaseEventType> = {
  submit: 'submitted',
  approve: 'approved',
  reject: 'rejected',
  reopen: 'reopened',
}

interface ChangeMeta {
  actor: string
  at?: string
}

function appendEvent(request: PurchaseRequest, type: PurchaseEventType, meta: ChangeMeta, comment?: string): PurchaseEvent[] {
  const trimmed = comment?.trim()
  return [
    ...request.history,
    {
      id: `${request.id}-E${request.history.length + 1}`,
      type,
      at: meta.at ?? new Date().toISOString(),
      actor: meta.actor,
      ...(trimmed ? { comment: trimmed } : {}),
    },
  ]
}

/** 처리를 반영한 새 요청을 돌려준다. 허용되지 않으면 PurchaseActionError를 던진다. */
export function applyPurchaseAction(request: PurchaseRequest, action: PurchaseAction, meta: ChangeMeta): PurchaseRequest {
  const check = checkPurchaseAction(request, action)
  if (!check.allowed) throw new PurchaseActionError(check.reason)
  const at = meta.at ?? new Date().toISOString()
  const comment = action.type === 'approve' || action.type === 'reject' ? action.comment : undefined
  return {
    ...request,
    status: nextStatus[action.type],
    updatedAt: at,
    history: appendEvent(request, eventType[action.type], { ...meta, at }, comment),
  }
}

function normalizeDraft(draft: PurchaseDraft, id: string) {
  const vendor = draft.vendor.trim()
  return {
    title: draft.title.trim(),
    department: draft.department,
    requester: draft.requester.trim(),
    neededBy: draft.neededBy,
    reason: draft.reason.trim(),
    ...(vendor ? { vendor } : {}),
    lines: draft.lines.map((l, i) => {
      const spec = l.spec?.trim()
      return { id: `${id}-L${i + 1}`, name: l.name.trim(), ...(spec ? { spec } : {}), quantity: l.quantity, unitPrice: l.unitPrice }
    }),
  }
}

/** 새 요청을 '작성 중' 상태로 만든다. 입력 검증은 호출 전에 validatePurchaseDraft로 한다. */
export function createPurchaseRequest(draft: PurchaseDraft, meta: ChangeMeta & { id: string }): PurchaseRequest {
  const at = meta.at ?? new Date().toISOString()
  const base: PurchaseRequest = {
    id: meta.id,
    ...normalizeDraft(draft, meta.id),
    status: 'draft',
    createdAt: at,
    updatedAt: at,
    history: [],
  }
  return { ...base, history: appendEvent(base, 'created', { ...meta, at }) }
}

/** 작성 중인 요청의 내용을 고친다. */
export function updatePurchaseRequest(request: PurchaseRequest, draft: PurchaseDraft, meta: ChangeMeta): PurchaseRequest {
  if (!canEditPurchase(request)) throw new PurchaseActionError('작성 중인 요청만 수정할 수 있습니다.')
  const at = meta.at ?? new Date().toISOString()
  return {
    ...request,
    ...normalizeDraft(draft, request.id),
    vendor: draft.vendor.trim() || undefined,
    updatedAt: at,
    history: appendEvent(request, 'updated', { ...meta, at }),
  }
}

/** 요청 번호: PR-YYMM-NNN (같은 달 안에서 일련번호) */
export function nextPurchaseId(existing: Pick<PurchaseRequest, 'id'>[], today: string): string {
  const prefix = `PR-${today.slice(2, 4)}${today.slice(5, 7)}-`
  const max = existing
    .filter((r) => r.id.startsWith(prefix))
    .reduce((m, r) => Math.max(m, Number(r.id.slice(prefix.length)) || 0), 0)
  return `${prefix}${String(max + 1).padStart(3, '0')}`
}

export function draftFromRequest(request: PurchaseRequest): PurchaseDraft {
  return {
    title: request.title,
    department: request.department,
    requester: request.requester,
    neededBy: request.neededBy,
    vendor: request.vendor ?? '',
    reason: request.reason,
    lines: request.lines.map((l) => ({ ...l })),
  }
}
