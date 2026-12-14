import { describe, expect, it } from 'vitest'
import { createMockPurchases } from './mockPurchases'
import { queryPurchases, defaultPurchaseListQuery } from './query'
import type { PurchaseDraft, PurchaseEventType, PurchaseStatus } from './types'
import {
  applyPurchaseAction,
  checkPurchaseAction,
  countDraftErrors,
  createPurchaseRequest,
  getNeededByAlert,
  nextPurchaseId,
  updatePurchaseRequest,
  validatePurchaseDraft,
} from './workflow'

const draft: PurchaseDraft = {
  title: ' 모니터 구매 ',
  department: '개발팀',
  requester: '윤시우',
  neededBy: '2026-12-20',
  vendor: '',
  reason: '신규 입사자',
  lines: [{ id: 'tmp-1', name: '모니터', spec: ' 27인치 ', quantity: 2, unitPrice: 289000 }],
}
const meta = { actor: '윤시우', at: '2026-12-14T01:00:00.000Z' }

describe('구매 요청 입력 검증', () => {
  it('정상 입력은 오류가 없다', () => {
    expect(countDraftErrors(validatePurchaseDraft(draft, '2026-12-14'))).toBe(0)
  })

  it('필수 항목·지난 필요일·품목 오류를 각각 알려준다', () => {
    const errors = validatePurchaseDraft(
      {
        ...draft,
        title: ' ',
        department: '',
        neededBy: '2026-12-13',
        lines: [
          { id: 'a', name: '', quantity: 0, unitPrice: 100 },
          { id: 'b', name: '키보드', quantity: 1.5, unitPrice: Number.NaN },
        ],
      },
      '2026-12-14',
    )
    expect(errors.title).toBeDefined()
    expect(errors.department).toBeDefined()
    expect(errors.neededBy).toContain('오늘 이후')
    expect(errors.lineErrors.a).toMatchObject({ name: expect.any(String), quantity: expect.any(String) })
    expect(errors.lineErrors.b).toMatchObject({ quantity: expect.any(String), unitPrice: expect.any(String) })
    expect(countDraftErrors(errors)).toBe(7)
  })

  it('품목이 없으면 오류', () => {
    expect(validatePurchaseDraft({ ...draft, lines: [] }, '2026-12-14').lines).toBeDefined()
  })
})

describe('구매 요청 처리 흐름', () => {
  it('작성 시 값을 정리하고 품목 id를 요청 번호 기준으로 다시 매긴다', () => {
    const r = createPurchaseRequest(draft, { ...meta, id: 'PR-2612-001' })
    expect(r).toMatchObject({ title: '모니터 구매', status: 'draft' })
    expect(r.vendor).toBeUndefined()
    expect(r.lines[0]).toEqual({ id: 'PR-2612-001-L1', name: '모니터', spec: '27인치', quantity: 2, unitPrice: 289000 })
    expect(r.history).toEqual([{ id: 'PR-2612-001-E1', type: 'created', at: meta.at, actor: '윤시우' }])
  })

  it('상태별로 허용되는 처리만 통과한다', () => {
    const r = createPurchaseRequest(draft, { ...meta, id: 'PR-1' })
    const allowed = (status: PurchaseStatus) => {
      const req = { ...r, status }
      return (['submit', 'approve', 'reject', 'reopen'] as const).filter(
        (type) => checkPurchaseAction(req, type === 'reject' ? { type, comment: '사유' } : { type }).allowed,
      )
    }
    expect(allowed('draft')).toEqual(['submit'])
    expect(allowed('submitted')).toEqual(['approve', 'reject'])
    expect(allowed('approved')).toEqual([])
    expect(allowed('rejected')).toEqual(['reopen'])
  })

  it('승인 대기 중에는 수정할 수 없다', () => {
    const submitted = applyPurchaseAction(createPurchaseRequest(draft, { ...meta, id: 'PR-1' }), { type: 'submit' }, meta)
    expect(() => updatePurchaseRequest(submitted, draft, meta)).toThrow('작성 중인 요청만')
  })

  it('요청 번호는 같은 달 안에서 이어진다', () => {
    expect(nextPurchaseId([{ id: 'PR-2612-007' }, { id: 'PR-2611-020' }], '2026-12-14')).toBe('PR-2612-008')
    expect(nextPurchaseId([{ id: 'PR-2611-020' }], '2026-12-01')).toBe('PR-2612-001')
  })
})

describe('필요일 알림', () => {
  const today = '2026-12-15'
  it('처리 중인 요청만, 필요일이 7일 안으로 다가왔을 때 알린다', () => {
    expect(getNeededByAlert({ status: 'draft', neededBy: '2026-12-22' }, today)).toEqual({ days: 7, label: 'D-7', tone: 'neutral' })
    expect(getNeededByAlert({ status: 'draft', neededBy: '2026-12-23' }, today)).toBeNull()
    expect(getNeededByAlert({ status: 'approved', neededBy: '2026-12-16' }, today)).toBeNull()
    expect(getNeededByAlert({ status: 'rejected', neededBy: '2026-12-01' }, today)).toBeNull()
  })
  it('3일 이내는 경고, 당일은 오늘까지, 지나면 지난 날수', () => {
    expect(getNeededByAlert({ status: 'submitted', neededBy: '2026-12-18' }, today)).toEqual({ days: 3, label: 'D-3', tone: 'warning' })
    expect(getNeededByAlert({ status: 'submitted', neededBy: '2026-12-15' }, today)).toEqual({ days: 0, label: '오늘까지', tone: 'warning' })
    expect(getNeededByAlert({ status: 'draft', neededBy: '2026-12-11' }, today)).toEqual({ days: -4, label: '4일 지남', tone: 'danger' })
  })
  it('연·월이 바뀌어도 날수를 맞게 센다', () => {
    expect(getNeededByAlert({ status: 'draft', neededBy: '2027-01-03' }, '2026-12-29')?.label).toBe('D-5')
  })
})

describe('구매 요청 목업', () => {
  const now = new Date('2026-12-14T03:00:00.000Z')
  const requests = createMockPurchases(now)
  const statusAfter: Record<PurchaseEventType, PurchaseStatus> = {
    created: 'draft',
    updated: 'draft',
    submitted: 'submitted',
    approved: 'approved',
    rejected: 'rejected',
    reopened: 'draft',
  }

  it('이력의 마지막 처리와 현재 상태가 일치하고, 이력은 시간순이다', () => {
    for (const r of requests) {
      expect(statusAfter[r.history.at(-1)!.type], r.id).toBe(r.status)
      const times = r.history.map((e) => e.at)
      expect(times, r.id).toEqual([...times].sort())
      expect(times.every((t) => t <= now.toISOString())).toBe(true)
    }
    expect(new Set(requests.map((r) => r.id)).size).toBe(requests.length)
  })

  it('네 가지 상태가 모두 들어 있고 상태 필터 건수가 맞다', () => {
    const counts = queryPurchases(requests, defaultPurchaseListQuery).statusCounts
    expect(counts.draft).toBeGreaterThan(0)
    expect(counts.submitted).toBeGreaterThan(0)
    expect(counts.approved).toBeGreaterThan(0)
    expect(counts.rejected).toBeGreaterThan(0)
    expect(counts.all).toBe(requests.length)
  })
})
