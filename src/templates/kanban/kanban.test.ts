import { describe, expect, it } from 'vitest'
import {
  addCard,
  addColumn,
  boardLanes,
  columnCards,
  defaultColumns,
  dueState,
  hasDraftErrors,
  isSameMove,
  matchesCard,
  moveCard,
  nextCardId,
  normalizeDraft,
  removeCard,
  moveColumn,
  removeColumn,
  renameColumn,
  resolveBeforeId,
  updateCard,
  validateCardDraft,
  validateColumnTitle,
  wipState,
} from './board'
import { createMockBoard } from './mockBoard'
import type { CardDraft, KanbanCard } from './types'

const card = (id: string, status: string, order: number, extra: Partial<KanbanCard> = {}): KanbanCard => ({
  id,
  title: `카드 ${id}`,
  status,
  order,
  priority: 'medium',
  labels: [],
  due: null,
  ...extra,
})

// todo: A B C / in_progress: D E
const board = [card('A', 'todo', 0), card('B', 'todo', 1), card('C', 'todo', 2), card('D', 'in_progress', 0), card('E', 'in_progress', 1)]
const ids = (cards: KanbanCard[], status: string) => columnCards(cards, status).map((c) => c.id)
const at = '2026-12-15T09:00:00.000Z'

describe('moveCard', () => {
  it('같은 열 안에서 순서를 바꾸고 0부터 다시 매긴다', () => {
    const next = moveCard(board, 'C', { status: 'todo', beforeId: 'A' }, { at })
    expect(ids(next, 'todo')).toEqual(['C', 'A', 'B'])
    expect(columnCards(next, 'todo').map((c) => c.order)).toEqual([0, 1, 2])
    expect(next.find((c) => c.id === 'C')?.updatedAt).toBe(at)
  })

  it('다른 열로 옮기면 두 열 모두 빈틈 없이 다시 매긴다', () => {
    const next = moveCard(board, 'A', { status: 'in_progress', beforeId: 'E' }, { at })
    expect(ids(next, 'todo')).toEqual(['B', 'C'])
    expect(ids(next, 'in_progress')).toEqual(['D', 'A', 'E'])
    expect(columnCards(next, 'todo').map((c) => c.order)).toEqual([0, 1])
    expect(columnCards(next, 'in_progress').map((c) => c.order)).toEqual([0, 1, 2])
  })

  it('beforeId가 없거나 그 열에 없으면 맨 끝에 둔다', () => {
    expect(ids(moveCard(board, 'A', { status: 'in_progress', beforeId: null }), 'in_progress')).toEqual(['D', 'E', 'A'])
    expect(ids(moveCard(board, 'A', { status: 'in_progress', beforeId: 'B' }), 'in_progress')).toEqual(['D', 'E', 'A'])
  })

  it('patch로 담당자·우선순위를 함께 바꾸고, 담당자를 비우면 속성을 지운다', () => {
    const assigned = moveCard(board, 'A', { status: 'todo', beforeId: null, patch: { assignee: '김서연', priority: 'urgent' } })
    expect(assigned.find((c) => c.id === 'A')).toMatchObject({ assignee: '김서연', priority: 'urgent' })
    const cleared = moveCard(assigned, 'A', { status: 'todo', beforeId: null, patch: { assignee: undefined } })
    expect(cleared.find((c) => c.id === 'A')).not.toHaveProperty('assignee')
    expect(cleared.find((c) => c.id === 'A')?.priority).toBe('urgent')
  })

  it('원래 배열은 바꾸지 않는다', () => {
    const copy = structuredClone(board)
    moveCard(board, 'A', { status: 'in_progress', beforeId: 'D' })
    expect(board).toEqual(copy)
  })

  it('없는 카드는 오류', () => {
    expect(() => moveCard(board, 'Z', { status: 'todo', beforeId: null })).toThrow('카드를 찾을 수 없습니다.')
  })
})

describe('isSameMove', () => {
  it('제자리(바로 뒤 카드 앞 또는 자기 앞)면 true', () => {
    expect(isSameMove(board, 'A', { status: 'todo', beforeId: 'B' })).toBe(true)
    expect(isSameMove(board, 'A', { status: 'todo', beforeId: 'A' })).toBe(true)
    expect(isSameMove(board, 'C', { status: 'todo', beforeId: null })).toBe(true)
  })
  it('자리·열·줄 값이 다르면 false', () => {
    expect(isSameMove(board, 'A', { status: 'todo', beforeId: null })).toBe(false)
    expect(isSameMove(board, 'A', { status: 'in_progress', beforeId: null })).toBe(false)
    expect(isSameMove(board, 'A', { status: 'todo', beforeId: 'B', patch: { priority: 'high' } })).toBe(false)
    expect(isSameMove(board, 'A', { status: 'todo', beforeId: 'B', patch: { priority: 'medium' } })).toBe(true)
  })
})

describe('resolveBeforeId (화면에 보이는 자리 → 전체 순서)', () => {
  it('보이는 카드 앞이면 그대로, 보이는 마지막 뒤면 전체 순서의 다음 카드 앞', () => {
    // B가 검색으로 가려져 A, C만 보일 때 A 뒤(보이는 마지막이 A라고 가정)에 놓으면 B 앞이다.
    expect(resolveBeforeId(board, 'D', 'todo', 'C', null)).toBe('C')
    expect(resolveBeforeId(board, 'D', 'todo', null, 'A')).toBe('B')
    expect(resolveBeforeId(board, 'D', 'todo', null, 'C')).toBeNull()
    expect(resolveBeforeId(board, 'D', 'todo', null, null)).toBeNull()
  })
  it('옮기는 카드 자신은 건너뛴다', () => {
    expect(resolveBeforeId(board, 'B', 'todo', null, 'A')).toBe('C')
  })
})

describe('카드 추가·수정·삭제', () => {
  const draft: CardDraft = { title: '  새 카드 ', status: 'in_progress', priority: 'high', labels: ['구매', '구매', ' '], due: '2026-12-20', assignee: ' ' }

  it('addCard: 정리해서 열 맨 끝에 넣는다', () => {
    const next = addCard(board, draft, { id: 'N', at })
    const added = next.find((c) => c.id === 'N')
    expect(added).toMatchObject({ title: '새 카드', order: 2, labels: ['구매'], createdAt: at, updatedAt: at })
    expect(added).not.toHaveProperty('assignee')
    expect(ids(next, 'in_progress')).toEqual(['D', 'E', 'N'])
  })

  it('updateCard: 내용만 바꾸면 자리 유지, 열을 바꾸면 새 열 맨 끝', () => {
    const renamed = updateCard(board, 'B', { title: '바뀐 제목' }, { at })
    expect(renamed.find((c) => c.id === 'B')).toMatchObject({ title: '바뀐 제목', order: 1, status: 'todo', updatedAt: at })
    const moved = updateCard(board, 'A', { status: 'in_progress' })
    expect(ids(moved, 'in_progress')).toEqual(['D', 'E', 'A'])
  })

  it('updateCard: undefined로 넘긴 항목은 지우고, 넘기지 않은 항목은 그대로 둔다', () => {
    const filled = [card('A', 'todo', 0, { assignee: '김', reviewer: '이', start: '2026-12-01', description: '설명' })]
    const cleared = updateCard(filled, 'A', { reviewer: undefined, start: undefined })[0]
    expect(cleared).toMatchObject({ assignee: '김', description: '설명' })
    expect(cleared).not.toHaveProperty('reviewer')
    expect(cleared).not.toHaveProperty('start')
  })

  it('removeCard', () => {
    expect(removeCard(board, 'B').map((c) => c.id)).toEqual(['A', 'C', 'D', 'E'])
  })

  it('nextCardId: 가장 큰 번호 다음, 없으면 101부터', () => {
    expect(nextCardId([])).toBe('OPS-101')
    expect(nextCardId([card('OPS-118', 'todo', 0), card('OPS-9', 'todo', 1), card('X-500', 'todo', 2)])).toBe('OPS-119')
  })

  it('validateCardDraft: 제목·열·기한', () => {
    const ok: CardDraft = { title: '제목', status: 'todo', priority: 'low', labels: [], due: null }
    expect(hasDraftErrors(validateCardDraft(ok, defaultColumns))).toBe(false)
    const errors = validateCardDraft({ ...ok, title: '  ', status: 'nope', due: '2026-02-30' }, defaultColumns)
    expect(Object.keys(errors).sort()).toEqual(['due', 'status', 'title'])
    expect(validateCardDraft({ ...ok, title: 'ㄱ'.repeat(101) }, defaultColumns).title).toContain('100자')
  })

  it('validateCardDraft: 꼬리표는 20자 이하', () => {
    const ok: CardDraft = { title: '제목', status: 'todo', priority: 'low', labels: ['ㄱ'.repeat(20)], due: null }
    expect(hasDraftErrors(validateCardDraft(ok, defaultColumns))).toBe(false)
    expect(validateCardDraft({ ...ok, labels: ['ㄱ'.repeat(21)] }, defaultColumns).labels).toContain('20자')
  })

  it('validateCardDraft: 검수자는 담당자와 달라야 한다', () => {
    const ok: CardDraft = { title: '제목', status: 'todo', priority: 'low', labels: [], due: null, assignee: '김', reviewer: '이' }
    expect(hasDraftErrors(validateCardDraft(ok, defaultColumns))).toBe(false)
    expect(validateCardDraft({ ...ok, reviewer: ' 김 ' }, defaultColumns).reviewer).toContain('다른 사람')
    expect(hasDraftErrors(validateCardDraft({ ...ok, assignee: undefined, reviewer: '김' }, defaultColumns))).toBe(false)
  })

  it('validateCardDraft: 시작일 형식, 기한은 시작일과 같거나 뒤', () => {
    const ok: CardDraft = { title: '제목', status: 'todo', priority: 'low', labels: [], start: '2026-12-10', due: '2026-12-10' }
    expect(hasDraftErrors(validateCardDraft(ok, defaultColumns))).toBe(false)
    expect(hasDraftErrors(validateCardDraft({ ...ok, due: null }, defaultColumns))).toBe(false)
    expect(validateCardDraft({ ...ok, due: '2026-12-09' }, defaultColumns).due).toContain('시작일')
    expect(Object.keys(validateCardDraft({ ...ok, start: '2026-12-32' }, defaultColumns))).toEqual(['start'])
  })

  it('normalizeDraft: 빈 설명·검수자·시작일은 빼고 이름은 앞뒤 공백을 없앤다', () => {
    expect(normalizeDraft({ ...draft, description: '   ' })).not.toHaveProperty('description')
    expect(normalizeDraft({ ...draft, reviewer: ' ', start: '' })).not.toHaveProperty('reviewer')
    expect(normalizeDraft({ ...draft, start: '' })).not.toHaveProperty('start')
    expect(normalizeDraft({ ...draft, reviewer: ' 이두리 ' }).reviewer).toBe('이두리')
  })
})

describe('wipState · dueState', () => {
  it('WIP 한도', () => {
    expect(wipState(5, undefined)).toBe('none')
    expect(wipState(3, 4)).toBe('ok')
    expect(wipState(4, 4)).toBe('full')
    expect(wipState(5, 4)).toBe('over')
  })

  it('기한: 지남·오늘·임박(3일 이내)·여유, 완료 열과 기한 없음은 null', () => {
    const today = '2026-12-15'
    expect(dueState({ due: '2026-12-13', status: 'todo' }, today, defaultColumns)).toEqual({ tone: 'overdue', text: '2일 지남' })
    expect(dueState({ due: '2026-12-15', status: 'todo' }, today, defaultColumns)).toEqual({ tone: 'today', text: '오늘까지' })
    expect(dueState({ due: '2026-12-18', status: 'todo' }, today, defaultColumns)).toEqual({ tone: 'soon', text: 'D-3' })
    expect(dueState({ due: '2026-12-19', status: 'todo' }, today, defaultColumns)?.tone).toBe('later')
    expect(dueState({ due: '2026-12-01', status: 'done' }, today, defaultColumns)).toBeNull()
    expect(dueState({ due: null, status: 'todo' }, today, defaultColumns)).toBeNull()
  })
})

describe('boardLanes · matchesCard', () => {
  const cards = [
    card('A', 'todo', 0, { assignee: '박민준', labels: ['구매'], title: '단가표 갱신' }),
    card('B', 'todo', 1, { assignee: '김서연' }),
    card('C', 'todo', 2),
  ]

  it('담당자 줄: 정한 순서 → 카드에만 있는 이름, 카드 없는 사람은 빼고 담당자 없음은 맨 끝', () => {
    const lanes = boardLanes(cards, 'assignee', ['김서연', '최지우'])
    expect(lanes.map((l) => l.title)).toEqual(['김서연', '박민준', '담당자 없음'])
    expect(lanes[2]?.patch).toEqual({ assignee: undefined })
  })

  it('우선순위 줄은 카드가 없어도 네 줄 모두, 없음이면 빈 목록', () => {
    expect(boardLanes([], 'priority').map((l) => l.key)).toEqual(['urgent', 'high', 'medium', 'low'])
    expect(boardLanes(cards, 'none')).toEqual([])
  })

  it('검색은 제목·번호·꼬리표, 담당자는 여러 명 중 하나, 꼬리표는 하나', () => {
    const none = { keyword: '', assignees: [], label: '' }
    expect(cards.filter((c) => matchesCard(c, { ...none, keyword: '단가' })).map((c) => c.id)).toEqual(['A'])
    expect(cards.filter((c) => matchesCard(c, { ...none, keyword: 'b' })).map((c) => c.id)).toEqual(['B'])
    expect(cards.filter((c) => matchesCard(c, { ...none, keyword: '구매' })).map((c) => c.id)).toEqual(['A'])
    expect(cards.filter((c) => matchesCard(c, { ...none, assignees: ['김서연', '박민준'] })).map((c) => c.id)).toEqual(['A', 'B'])
    expect(cards.filter((c) => matchesCard(c, { ...none, label: '구매' })).map((c) => c.id)).toEqual(['A'])
  })
})

describe('createMockBoard', () => {
  const now = new Date('2026-12-15T09:00:00+09:00')
  const cards = createMockBoard(now)

  it('열마다 순서가 0부터 이어지고 번호가 겹치지 않는다', () => {
    expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length)
    for (const column of defaultColumns) {
      expect(columnCards(cards, column.id).map((c) => c.order)).toEqual(columnCards(cards, column.id).map((_, i) => i))
    }
  })

  it('모든 카드가 검증을 통과하고, 기한 지남·오늘까지가 섞여 있다', () => {
    for (const c of cards) expect(hasDraftErrors(validateCardDraft(c, defaultColumns))).toBe(false)
    const tones = cards.map((c) => dueState(c, '2026-12-15', defaultColumns)?.tone)
    expect(tones).toContain('overdue')
    expect(tones).toContain('today')
  })

  it('진행 중·검토 중 열은 WIP 한도에 꽉 차 있다', () => {
    for (const column of defaultColumns.filter((c) => c.wipLimit)) {
      expect(wipState(columnCards(cards, column.id).length, column.wipLimit)).toBe('full')
    }
  })
})

describe('열 추가', () => {
  it('addColumn: 완료 열 앞에 col-N id로 넣고, 완료 열이 없으면 맨 끝에 넣는다', () => {
    const once = addColumn(defaultColumns, '  보류 ')
    expect(once.map((c) => c.id)).toEqual(['todo', 'in_progress', 'review', 'col-1', 'done'])
    expect(once[3]).toEqual({ id: 'col-1', title: '보류' })
    expect(addColumn(once, '배포 대기').find((c) => c.title === '배포 대기')?.id).toBe('col-2')
    expect(addColumn([{ id: 'a', title: 'A' }], 'B').map((c) => c.title)).toEqual(['A', 'B'])
    expect(defaultColumns).toHaveLength(4)
  })

  it('validateColumnTitle: 빈 이름, 20자 초과, 같은 이름은 막는다', () => {
    expect(validateColumnTitle(defaultColumns, '보류')).toBeNull()
    expect(validateColumnTitle(defaultColumns, '  ')).toContain('입력')
    expect(validateColumnTitle(defaultColumns, 'ㄱ'.repeat(21))).toContain('20자')
    expect(validateColumnTitle(defaultColumns, ' 완료 ')).toContain('같은 이름')
    expect(() => addColumn(defaultColumns, '완료')).toThrow('같은 이름')
  })
})

describe('열 이름 바꾸기·삭제', () => {
  it('renameColumn: 자기 이름과는 비교하지 않고, 다른 열과 같은 이름은 막는다', () => {
    expect(renameColumn(defaultColumns, 'review', ' 검수 중 ').find((c) => c.id === 'review')).toEqual({ id: 'review', title: '검수 중', wipLimit: 3 })
    expect(() => renameColumn(defaultColumns, 'review', '검토 중')).not.toThrow()
    expect(() => renameColumn(defaultColumns, 'review', '완료')).toThrow('같은 이름')
    expect(() => renameColumn(defaultColumns, 'nope', '새 이름')).toThrow('없는 열')
  })

  it('removeColumn: 카드는 고른 열 맨 끝으로 순서대로 옮기고, 빈 열은 그냥 지운다', () => {
    // todo: A B C / in_progress: D E
    const result = removeColumn(defaultColumns, board, 'todo', 'in_progress', { at })
    expect(result.columns.map((c) => c.id)).toEqual(['in_progress', 'review', 'done'])
    expect(ids(result.cards, 'in_progress')).toEqual(['D', 'E', 'A', 'B', 'C'])
    expect(result.cards.find((c) => c.id === 'A')).toMatchObject({ status: 'in_progress', order: 2, updatedAt: at })
    expect(removeColumn(defaultColumns, board, 'review', null).cards).toBe(board)
  })

  it('moveColumn: 옮긴 뒤 자리로 넣고, 범위를 벗어나면 양 끝으로 맞춘다', () => {
    const order = (cols: typeof defaultColumns) => cols.map((c) => c.id)
    expect(order(moveColumn(defaultColumns, 'todo', 2))).toEqual(['in_progress', 'review', 'todo', 'done'])
    expect(order(moveColumn(defaultColumns, 'done', 0))).toEqual(['done', 'todo', 'in_progress', 'review'])
    expect(order(moveColumn(defaultColumns, 'review', 99))).toEqual(['todo', 'in_progress', 'done', 'review'])
    expect(order(moveColumn(defaultColumns, 'review', -1))).toEqual(['review', 'todo', 'in_progress', 'done'])
    expect(moveColumn(defaultColumns, 'review', 2)).toEqual(defaultColumns)
    expect(() => moveColumn(defaultColumns, 'nope', 0)).toThrow('없는 열')
  })

  it('removeColumn: 옮길 열이 없거나 자기 자신이면, 열이 하나뿐이면 막는다', () => {
    expect(() => removeColumn(defaultColumns, board, 'todo', null)).toThrow('옮길 열')
    expect(() => removeColumn(defaultColumns, board, 'todo', 'todo')).toThrow('옮길 열')
    expect(() => removeColumn([{ id: 'todo', title: '할 일' }], [], 'todo', null)).toThrow('하나뿐')
  })
})
