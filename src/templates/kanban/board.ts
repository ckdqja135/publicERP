/**
 * 칸반 보드의 규칙. 화면과 분리된 순수 함수라 서버에서도 같은 규칙을 쓸 수 있다.
 * 카드 목록을 받아 새 카드 목록을 돌려준다 (원래 배열은 바꾸지 않는다).
 */
import type { IconName } from '../../ui-kit/Icon'
import type { BoardColumn, CardDraft, CardMove, CardPriority, KanbanCard } from './types'

/** 기본 열. 내 업무 흐름에 맞게 바꾸거나 columns prop으로 넘긴다. */
export const defaultColumns: BoardColumn[] = [
  { id: 'todo', title: '할 일' },
  { id: 'in_progress', title: '진행 중', wipLimit: 4 },
  { id: 'review', title: '검토 중', wipLimit: 3 },
  { id: 'done', title: '완료', done: true },
]

export const cardPriorities: CardPriority[] = ['urgent', 'high', 'medium', 'low']

/** 우선순위는 색만으로 구분하지 않도록 모양이 다른 아이콘과 이름을 함께 쓴다. */
export const priorityMeta: Record<CardPriority, { label: string; icon: IconName }> = {
  urgent: { label: '긴급', icon: 'alert' },
  high: { label: '높음', icon: 'arrowUp' },
  medium: { label: '보통', icon: 'minus' },
  low: { label: '낮음', icon: 'arrowDown' },
}

export class BoardError extends Error {
  override name = 'BoardError'
}

export const TITLE_MAX = 100
/** 꼬리표·열 이름 길이 한도 */
export const LABEL_MAX = 20
export const COLUMN_TITLE_MAX = 20

function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const time = Date.parse(value)
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value
}

const byOrder = (a: KanbanCard, b: KanbanCard) => a.order - b.order || a.id.localeCompare(b.id)

/** 한 열의 카드를 순서대로 */
export function columnCards(cards: KanbanCard[], status: string): KanbanCard[] {
  return cards.filter((c) => c.status === status).sort(byOrder)
}

/** 열 맨 끝 순서 값 */
export function nextOrder(cards: KanbanCard[], status: string): number {
  return cards.reduce((max, c) => (c.status === status && c.order >= max ? c.order + 1 : max), 0)
}

/** 다음 카드 번호 PREFIX-NNN. 서버가 번호를 정한다면 쓰지 않아도 된다. */
export function nextCardId(cards: KanbanCard[], prefix = 'OPS'): string {
  const pattern = new RegExp(`^${prefix}-(\\d+)$`)
  const max = cards.reduce((m, c) => Math.max(m, Number(pattern.exec(c.id)?.[1] ?? 0)), 100)
  return `${prefix}-${max + 1}`
}

export interface CardDraftErrors {
  title?: string
  status?: string
  reviewer?: string
  labels?: string
  start?: string
  due?: string
}

export function validateCardDraft(draft: CardDraft, columns: BoardColumn[]): CardDraftErrors {
  const errors: CardDraftErrors = {}
  const title = draft.title.trim()
  if (!title) errors.title = '카드 제목을 입력하세요.'
  else if (title.length > TITLE_MAX) errors.title = `카드 제목은 ${TITLE_MAX}자 이하로 입력하세요.`
  if (!columns.some((c) => c.id === draft.status)) errors.status = '없는 열입니다. 열을 다시 고르세요.'
  const reviewer = draft.reviewer?.trim()
  if (reviewer && reviewer === draft.assignee?.trim()) errors.reviewer = '검수자는 담당자와 다른 사람으로 정하세요.'
  if (draft.labels.some((l) => l.trim().length > LABEL_MAX)) errors.labels = `꼬리표는 ${LABEL_MAX}자 이하로 입력하세요.`
  if (draft.start && !isDateKey(draft.start)) errors.start = '시작일 형식이 올바르지 않습니다.'
  if (draft.due !== null && !isDateKey(draft.due)) errors.due = '기한 형식이 올바르지 않습니다.'
  else if (draft.due && draft.start && !errors.start && draft.due < draft.start) errors.due = '기한은 시작일과 같거나 뒤여야 합니다.'
  return errors
}

export function hasDraftErrors(errors: CardDraftErrors): boolean {
  return Object.keys(errors).length > 0
}

/** 저장할 모양으로 정리한다: 앞뒤 공백 제거, 빈 담당자·검수자·시작일·설명 빼기, 꼬리표 중복 제거. */
export function normalizeDraft(draft: CardDraft): CardDraft {
  const assignee = draft.assignee?.trim()
  const reviewer = draft.reviewer?.trim()
  const description = draft.description?.trim()
  return {
    title: draft.title.trim(),
    status: draft.status,
    ...(assignee ? { assignee } : {}),
    ...(reviewer ? { reviewer } : {}),
    priority: draft.priority,
    labels: [...new Set(draft.labels.map((l) => l.trim()).filter(Boolean))],
    ...(draft.start ? { start: draft.start } : {}),
    due: draft.due,
    ...(description ? { description } : {}),
  }
}

/** 새 카드를 그 열 맨 끝에 넣는다. */
export function addCard(cards: KanbanCard[], draft: CardDraft, meta: { id: string; at?: string }): KanbanCard[] {
  const at = meta.at ?? new Date().toISOString()
  const card: KanbanCard = { id: meta.id, ...normalizeDraft(draft), order: nextOrder(cards, draft.status), createdAt: at, updatedAt: at }
  return [...cards, card]
}

/** 카드 내용을 바꾼다. 열(status)을 바꾸면 새 열의 맨 끝으로 간다. */
export function updateCard(cards: KanbanCard[], id: string, changes: Partial<CardDraft>, meta: { at?: string } = {}): KanbanCard[] {
  const card = cards.find((c) => c.id === id)
  if (!card) throw new BoardError('카드를 찾을 수 없습니다.')
  const { id: _id, order, createdAt, updatedAt: _updatedAt, ...current } = card
  const next = normalizeDraft({ ...current, ...changes })
  const moved = next.status !== card.status
  const updated: KanbanCard = {
    id,
    ...next,
    order: moved ? nextOrder(cards, next.status) : order,
    ...(createdAt ? { createdAt } : {}),
    updatedAt: meta.at ?? new Date().toISOString(),
  }
  return cards.map((c) => (c.id === id ? updated : c))
}

/** 카드를 지운다. */
export function removeCard(cards: KanbanCard[], id: string): KanbanCard[] {
  return cards.filter((c) => c.id !== id)
}

/** 끌어 놓기 전 자리와 같은 곳인지 (같으면 저장할 필요가 없다) */
export function isSameMove(cards: KanbanCard[], id: string, move: CardMove): boolean {
  const card = cards.find((c) => c.id === id)
  if (!card || card.status !== move.status) return false
  if (move.patch && Object.entries(move.patch).some(([k, v]) => card[k as keyof KanbanCard] !== v)) return false
  const column = columnCards(cards, card.status)
  const next = column[column.findIndex((c) => c.id === id) + 1]
  return (next?.id ?? null) === move.beforeId || move.beforeId === id
}

/**
 * 카드를 move가 가리키는 자리로 옮긴다. 옮긴 열은 순서를 0부터 다시 매긴다.
 * beforeId가 그 열에 없으면 맨 끝에 둔다.
 */
export function moveCard(cards: KanbanCard[], id: string, move: CardMove, meta: { at?: string } = {}): KanbanCard[] {
  const card = cards.find((c) => c.id === id)
  if (!card) throw new BoardError('카드를 찾을 수 없습니다.')
  const changed = move.patch ? normalizeDraft({ ...card, ...move.patch }) : null
  const moved: KanbanCard = {
    ...card,
    ...(changed ? { assignee: changed.assignee, priority: changed.priority } : {}),
    status: move.status,
    updatedAt: meta.at ?? new Date().toISOString(),
  }
  if (changed && !changed.assignee) delete moved.assignee
  const rest = cards.filter((c) => c.id !== id)
  const target = columnCards(rest, move.status)
  const index = move.beforeId ? target.findIndex((c) => c.id === move.beforeId) : -1
  target.splice(index === -1 ? target.length : index, 0, moved)
  const orders = new Map(target.map((c, i) => [c.id, i]))
  // 원래 열의 순서도 빈틈 없이 다시 매긴다.
  if (card.status !== move.status) columnCards(rest, card.status).forEach((c, i) => orders.set(c.id, i))
  const next = cards.map((c) => {
    const base = c.id === id ? moved : c
    const order = orders.get(c.id)
    return order === undefined || order === base.order ? base : { ...base, order }
  })
  return next
}

/** 열 이름 검사. 이름을 바꿀 때는 exceptId에 그 열 id를 넘겨 자기 이름과는 비교하지 않는다. 문제가 없으면 null */
export function validateColumnTitle(columns: BoardColumn[], title: string, exceptId?: string): string | null {
  const name = title.trim()
  if (!name) return '열 이름을 입력하세요.'
  if (name.length > COLUMN_TITLE_MAX) return `열 이름은 ${COLUMN_TITLE_MAX}자 이하로 입력하세요.`
  if (columns.some((c) => c.id !== exceptId && c.title === name)) return '같은 이름의 열이 이미 있습니다.'
  return null
}

/** 새 열을 완료 열 앞에 넣는다 (완료 열이 없으면 맨 끝). id는 col-1, col-2 … 중 비어 있는 것. */
export function addColumn(columns: BoardColumn[], title: string): BoardColumn[] {
  const problem = validateColumnTitle(columns, title)
  if (problem) throw new BoardError(problem)
  let n = 1
  while (columns.some((c) => c.id === `col-${n}`)) n++
  const column: BoardColumn = { id: `col-${n}`, title: title.trim() }
  const at = columns.findIndex((c) => c.done)
  return at === -1 ? [...columns, column] : [...columns.slice(0, at), column, ...columns.slice(at)]
}

/** 열 이름을 바꾼다. */
export function renameColumn(columns: BoardColumn[], id: string, title: string): BoardColumn[] {
  if (!columns.some((c) => c.id === id)) throw new BoardError('없는 열입니다.')
  const problem = validateColumnTitle(columns, title, id)
  if (problem) throw new BoardError(problem)
  return columns.map((c) => (c.id === id ? { ...c, title: title.trim() } : c))
}

/** 열을 index번째 자리(0이 맨 왼쪽)로 옮긴다. 범위를 벗어난 index는 양 끝으로 맞춘다. */
export function moveColumn(columns: BoardColumn[], id: string, index: number): BoardColumn[] {
  const column = columns.find((c) => c.id === id)
  if (!column) throw new BoardError('없는 열입니다.')
  const rest = columns.filter((c) => c.id !== id)
  const at = Math.max(0, Math.min(rest.length, index))
  return [...rest.slice(0, at), column, ...rest.slice(at)]
}

/**
 * 열을 지운다. 그 열에 카드가 있으면 moveTo 열의 맨 끝으로 순서대로 옮긴다 (카드가 없으면 moveTo는 null이어도 된다).
 * 열이 하나뿐이면 지울 수 없다.
 */
export function removeColumn(
  columns: BoardColumn[],
  cards: KanbanCard[],
  id: string,
  moveTo: string | null,
  meta: { at?: string } = {},
): { columns: BoardColumn[]; cards: KanbanCard[] } {
  if (!columns.some((c) => c.id === id)) throw new BoardError('없는 열입니다.')
  if (columns.length === 1) throw new BoardError('열이 하나뿐이라 지울 수 없습니다.')
  const moving = columnCards(cards, id)
  const rest = columns.filter((c) => c.id !== id)
  if (moving.length === 0) return { columns: rest, cards }
  const target = rest.find((c) => c.id === moveTo)
  if (!target) throw new BoardError('카드를 옮길 열을 고르세요.')
  const at = meta.at ?? new Date().toISOString()
  const start = nextOrder(cards, target.id)
  const moved = new Map(moving.map((c, i) => [c.id, { ...c, status: target.id, order: start + i, updatedAt: at }]))
  return { columns: rest, cards: cards.map((c) => moved.get(c.id) ?? c) }
}

/** 진행 중 업무 제한(WIP) 상태: 한도 없음 · 여유 · 한도 도달 · 초과 */
export function wipState(count: number, limit: number | undefined): 'none' | 'ok' | 'full' | 'over' {
  if (!limit) return 'none'
  if (count > limit) return 'over'
  return count === limit ? 'full' : 'ok'
}

export interface DueState {
  tone: 'overdue' | 'today' | 'soon' | 'later'
  /** 'D-2', '오늘까지', '3일 지남'. 여유가 있으면 빈 문자열 */
  text: string
}

/** 기한 상태. 기한이 없거나 끝난 열(done)에 있으면 null */
export function dueState(card: Pick<KanbanCard, 'due' | 'status'>, today: string, columns: BoardColumn[]): DueState | null {
  if (!card.due || columns.find((c) => c.id === card.status)?.done) return null
  const days = Math.round((Date.parse(card.due) - Date.parse(today)) / 86_400_000)
  if (days < 0) return { tone: 'overdue', text: `${-days}일 지남` }
  if (days === 0) return { tone: 'today', text: '오늘까지' }
  if (days <= 3) return { tone: 'soon', text: `D-${days}` }
  return { tone: 'later', text: '' }
}

/** 짧은 날짜: '2026-12-03' → '12.3' */
export function shortDate(key: string): string {
  const [, m, d] = key.split('-').map(Number)
  return `${m}.${d}`
}

export type LaneBy = 'none' | 'assignee' | 'priority'

export interface Lane {
  key: string
  title: string
  /** 이 줄에 놓으면 카드에 적용할 값 */
  patch: NonNullable<CardMove['patch']>
}

/** 줄(스윔레인) 목록. 담당자: 정한 순서 → 나머지 → 담당자 없음, 우선순위: 긴급 → 낮음 (카드가 없어도 모두) */
export function boardLanes(cards: KanbanCard[], by: LaneBy, assignees: string[] = []): Lane[] {
  if (by === 'priority') return cardPriorities.map((p) => ({ key: p, title: priorityMeta[p].label, patch: { priority: p } }))
  if (by !== 'assignee') return []
  const names = [...new Set([...assignees, ...cards.flatMap((c) => (c.assignee ? [c.assignee] : []))])]
  const lanes: Lane[] = names.filter((n) => cards.some((c) => c.assignee === n)).map((n) => ({ key: n, title: n, patch: { assignee: n } }))
  if (cards.some((c) => !c.assignee)) lanes.push({ key: '', title: '담당자 없음', patch: { assignee: undefined } })
  return lanes
}

/** 카드가 들어갈 줄의 key */
export function laneKey(card: KanbanCard, by: LaneBy): string {
  if (by === 'priority') return card.priority
  if (by === 'assignee') return card.assignee ?? ''
  return ''
}

export interface BoardFilter {
  keyword: string
  /** 고른 담당자들. 비어 있으면 전체 */
  assignees: string[]
  /** 꼬리표 하나. 빈 값이면 전체 */
  label: string
}

export function matchesCard(card: KanbanCard, filter: BoardFilter): boolean {
  const keyword = filter.keyword.trim().toLowerCase()
  if (filter.assignees.length > 0 && !filter.assignees.includes(card.assignee ?? '')) return false
  if (filter.label && !card.labels.includes(filter.label)) return false
  if (!keyword) return true
  return [card.title, card.id, ...card.labels].some((text) => text.toLowerCase().includes(keyword))
}

/**
 * 화면에 보이는 자리(검색으로 일부만 보일 수 있다)를 전체 순서의 beforeId로 바꾼다.
 * 보이는 카드 beforeId가 있으면 그 앞, 없으면 보이는 마지막 카드(afterId) 바로 다음 카드 앞, 둘 다 없으면 열 맨 끝(null).
 */
export function resolveBeforeId(cards: KanbanCard[], id: string, status: string, beforeId: string | null, afterId: string | null): string | null {
  if (beforeId) return beforeId
  if (!afterId) return null
  const column = columnCards(cards.filter((c) => c.id !== id), status)
  return column[column.findIndex((c) => c.id === afterId) + 1]?.id ?? null
}
