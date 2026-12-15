import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { Icon } from '../../ui-kit/Icon'
import { COLUMN_TITLE_MAX, dueState, laneKey, moveColumn, priorityMeta, shortDate, wipState, type Lane, type LaneBy } from './board'
import type { BoardColumn, KanbanCard } from './types'

/** 마우스는 이만큼(px) 움직여야 끌기로 본다. 그보다 작으면 누르기(상세 열기)다. */
const DRAG_THRESHOLD = 4
/** 터치는 이만큼(ms) 누르고 있어야 끌기를 시작한다. 그 전에 움직이면 화면 스크롤이다. */
const LONG_PRESS_MS = 350
/** 끄는 중 보드 가장자리에서 이 폭(px) 안에 들어오면 그쪽으로 스크롤한다. */
const EDGE = 56

/** 놓을 자리: 그 칸(열 × 줄)에 보이는 카드 중 index번째 앞 (옮기는 카드는 빼고 센다) */
interface Target {
  status: string
  lane: string
  index: number
}

/** 화면에 보이는 카드 기준의 놓을 자리. 바깥에서 전체 순서로 바꾼다 (resolveBeforeId). */
export interface BoardDrop {
  status: string
  lane: string
  /** 바로 뒤에 올 카드 (보이는 카드 중) */
  beforeId: string | null
  /** 바로 앞에 올 카드 (beforeId가 없을 때, 보이는 카드 중 마지막) */
  afterId: string | null
}

interface PointerDrag {
  /** card: 카드 끌기, column: 열 머리 끌기(열 순서 바꾸기) */
  kind: 'card' | 'column'
  id: string
  pointerId: number
  touch: boolean
  element: HTMLElement
  startX: number
  startY: number
  x: number
  y: number
  offsetX: number
  offsetY: number
  width: number
  active: boolean
  timer: number | null
  target: Target | null
  /** 열을 놓을 자리 (옮긴 뒤 순서, 0이 맨 왼쪽). 보드 밖이면 null */
  index: number | null
}

export interface KanbanBoardProps {
  columns: BoardColumn[]
  /** 보여줄 카드 (검색·필터를 거친 결과) */
  cards: KanbanCard[]
  /** 열마다 거르기 전 전체 카드 수 (진행 중 업무 제한 계산) */
  totals: Record<string, number>
  /** 줄(스윔레인). 비어 있으면 줄 없이 열만 그린다. */
  lanes: Lane[]
  laneBy: LaneBy
  collapsedColumns: Set<string>
  onToggleColumn: (id: string) => void
  collapsedLanes: Set<string>
  onToggleLane: (key: string) => void
  selectedId: string | null
  /** 꼬리표 색 순서 */
  labelOrder: string[]
  /** 담당자 얼굴 색 순서 */
  assigneeOrder: string[]
  today: string
  onOpenCard: (id: string) => void
  onDrop: (id: string, drop: BoardDrop) => void
  /** 열 아래 ‘카드 추가’로 제목만 적어 바로 만든다. 예외 메시지는 입력란 아래에 보여준다. */
  onQuickAdd: (status: string, lane: string, title: string) => Promise<void>
  /** 열 머리 오른쪽 끝의 + 로 열을 추가한다. 없으면 버튼을 그리지 않는다. 예외 메시지는 입력란 아래에 보여준다. */
  onAddColumn?: (title: string) => Promise<void>
  /** 열 머리의 연필 버튼으로 열 편집(이름 바꾸기·삭제)을 연다. 없으면 버튼을 그리지 않는다. */
  onEditColumn?: (id: string) => void
  /** 열 머리를 끌거나 손잡이에서 Space·←→로 열 순서를 바꾼다. index는 옮긴 뒤 자리. 없으면 옮길 수 없다. */
  onMoveColumn?: (id: string, index: number) => void
}

/** 색 순서(1~6). 목록에 없으면 0(회색) */
function hueIndex(order: string[], value: string): number {
  const i = order.indexOf(value)
  return i === -1 ? 0 : (i % 6) + 1
}

/** 얼굴 글자: 한글 세 글자 이름은 이름 두 글자, 그 밖에는 앞 두 글자 */
function initials(name: string): string {
  return /^[가-힣]{3}$/.test(name) ? name.slice(1) : name.slice(0, 2)
}

export function Avatar({ name, order }: { name: string | undefined; order: string[] }) {
  if (!name) return <span className="kb-avatar kb-avatar--empty" aria-hidden="true" />
  return (
    <span className="kb-avatar" style={{ '--kb-c': `var(--kb-hue-${hueIndex(order, name)})` } as CSSProperties} aria-hidden="true">
      {initials(name)}
    </span>
  )
}

export function LabelChip({ label, order }: { label: string; order: string[] }) {
  return (
    <span className="kb-label" style={{ '--kb-c': `var(--kb-hue-${hueIndex(order, label)})` } as CSSProperties}>
      {label}
    </span>
  )
}

export function PriorityIcon({ priority }: { priority: KanbanCard['priority'] }) {
  const meta = priorityMeta[priority]
  return (
    <span className={`kb-priority kb-priority--${priority}`} title={`우선순위 ${meta.label}`}>
      <Icon name={meta.icon} size={14} />
      <span className="erp-visually-hidden">우선순위 {meta.label}</span>
    </span>
  )
}

/** 카드 겉모습. 보드의 카드와 끄는 중 손에 든 카드가 같이 쓴다. */
function CardBody({ card, done, due, labelOrder, assigneeOrder }: { card: KanbanCard; done: boolean; due: ReturnType<typeof dueState>; labelOrder: string[]; assigneeOrder: string[] }) {
  return (
    <>
      <span className="kb-card__top">
        <span className="kb-card__key erp-mono">
          {done && <Icon name="check" size={12} />}
          {card.id}
        </span>
        <PriorityIcon priority={card.priority} />
      </span>
      <span className="kb-card__title">{card.title}</span>
      {card.labels.length > 0 && (
        <span className="kb-card__labels">
          {card.labels.map((l) => (
            <LabelChip key={l} label={l} order={labelOrder} />
          ))}
        </span>
      )}
      <span className="kb-card__foot">
        {card.due ? (
          <span className={`kb-due${due ? ` kb-due--${due.tone}` : ''} erp-num`}>
            <Icon name={due?.tone === 'overdue' ? 'alert' : 'calendar'} size={13} />
            {shortDate(card.due)}
            {due?.text && <span className="kb-due__text">{due.text}</span>}
          </span>
        ) : (
          <span />
        )}
        <Avatar name={card.assignee} order={assigneeOrder} />
      </span>
    </>
  )
}

/** 칸반 보드: 상태별 열, (선택) 담당자·우선순위별 줄, 끌어서 옮기기, 키보드로 옮기기, 빠른 추가. */
export function KanbanBoard({
  columns,
  cards,
  totals,
  lanes,
  laneBy,
  collapsedColumns,
  onToggleColumn,
  collapsedLanes,
  onToggleLane,
  selectedId,
  labelOrder,
  assigneeOrder,
  today,
  onOpenCard,
  onDrop,
  onQuickAdd,
  onAddColumn,
  onEditColumn,
  onMoveColumn,
}: KanbanBoardProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const pointer = useRef<PointerDrag | null>(null)
  const suppressClick = useRef(false)
  const focusAfterMove = useRef<string | null>(null)
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; offsetX: number; offsetY: number; width: number; target: Target | null } | null>(null)
  const [lift, setLift] = useState<{ id: string; target: Target } | null>(null)
  const [columnDrag, setColumnDrag] = useState<{ id: string; x: number; y: number; offsetX: number; offsetY: number; width: number; index: number | null } | null>(null)
  const [columnLift, setColumnLift] = useState<{ id: string; index: number } | null>(null)
  const focusColumnGrip = useRef<string | null>(null)
  const [announce, setAnnounce] = useState('')
  const [adding, setAdding] = useState<string | null>(null)
  const addInputRef = useRef<HTMLInputElement>(null)
  const [addingColumn, setAddingColumn] = useState(false)
  const columnInputRef = useRef<HTMLInputElement>(null)
  const columnButtonRef = useRef<HTMLButtonElement>(null)
  const focusColumnButton = useRef(false)
  const hintId = useId()

  const rows: Lane[] = lanes.length > 0 ? lanes : [{ key: '', title: '', patch: {} }]
  const columnById = new Map(columns.map((c) => [c.id, c]))
  const laneById = new Map(rows.map((l) => [l.key, l]))
  const byId = new Map(cards.map((c) => [c.id, c]))
  const movingId = drag?.target ? drag.id : (lift?.id ?? null)
  const target = drag?.target ?? lift?.target ?? null
  // 끌거나 들고 있는 열은 놓을 자리에 미리 옮겨 그린다.
  const columnOrder = columnDrag && columnDrag.index !== null ? { id: columnDrag.id, index: columnDrag.index } : columnLift
  const shownColumns = columnOrder ? moveColumn(columns, columnOrder.id, columnOrder.index) : columns

  /** 한 칸(열 × 줄)의 카드를 순서대로 */
  const cellCards = (status: string, lane: string) =>
    cards.filter((c) => c.status === status && laneKey(c, laneBy) === lane).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))

  // 키보드로 옮긴 카드는 다른 칸에서 다시 그려지므로 포커스를 그 카드로 돌려준다.
  useEffect(() => {
    const id = focusAfterMove.current
    if (!id) return
    const el = scrollRef.current?.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"] .kb-card`)
    if (el) {
      el.focus()
      focusAfterMove.current = null
    }
  })

  // 키보드로 옮긴 열은 머리가 다시 배치되므로 포커스를 손잡이로 돌려준다.
  useEffect(() => {
    const id = focusColumnGrip.current
    if (!id) return
    focusColumnGrip.current = null
    const el = scrollRef.current?.querySelector<HTMLElement>(`[data-col-id="${CSS.escape(id)}"] .kb-col-head__grip`)
    if (el && document.activeElement !== el) el.focus()
  })

  // ‘카드 추가’를 누르면 입력란으로 포커스를 옮긴다.
  useEffect(() => {
    if (adding) addInputRef.current?.focus()
  }, [adding])

  // 열 추가 입력란을 열면 그리로, 닫으면 + 버튼으로 포커스를 옮긴다.
  useEffect(() => {
    if (addingColumn) columnInputRef.current?.focus()
    else if (focusColumnButton.current) columnButtonRef.current?.focus()
    focusColumnButton.current = false
  }, [addingColumn])

  function closeColumnForm() {
    focusColumnButton.current = true
    setAddingColumn(false)
  }

  function describe(t: Target): string {
    const lane = lanes.length > 0 ? `, ${laneById.get(t.lane)?.title ?? ''} 줄` : ''
    return `${columnById.get(t.status)?.title ?? t.status} 열${lane}, ${t.index + 1}번째 자리`
  }

  function finish(id: string, t: Target) {
    const list = cellCards(t.status, t.lane).filter((c) => c.id !== id)
    // 접힌 열에 놓으면 맨 끝으로 간다.
    const index = collapsedColumns.has(t.status) ? list.length : t.index
    const before = list[index]?.id ?? null
    const after = before ? null : (list[list.length - 1]?.id ?? null)
    onDrop(id, { status: t.status, lane: t.lane, beforeId: before, afterId: after })
  }

  /** 포인터 아래의 칸과 그 안의 자리. 칸 밖(머리글 등)이면 null */
  function findTarget(x: number, y: number, id: string): Target | null {
    const cells = scrollRef.current?.querySelectorAll<HTMLElement>('[data-cell]') ?? []
    for (const cell of cells) {
      const r = cell.getBoundingClientRect()
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue
      const items = [...cell.querySelectorAll<HTMLElement>('[data-card-id]')].filter((el) => el.dataset.cardId !== id)
      const index = items.findIndex((el) => {
        const ir = el.getBoundingClientRect()
        return y < ir.top + ir.height / 2
      })
      return { status: cell.dataset.status ?? '', lane: cell.dataset.lane ?? '', index: index === -1 ? items.length : index }
    }
    return null
  }

  function sameTarget(a: Target | null, b: Target | null) {
    return a?.status === b?.status && a?.lane === b?.lane && a?.index === b?.index
  }

  /** 열을 놓을 자리: 옮기는 열을 뺀 열 머리 중 가운데가 포인터보다 왼쪽에 있는 수 */
  function findColumnIndex(x: number, id: string): number {
    const heads = [...(scrollRef.current?.querySelectorAll<HTMLElement>('[data-col-id]') ?? [])].filter((el) => el.dataset.colId !== id)
    return heads.filter((el) => {
      const r = el.getBoundingClientRect()
      return r.left + r.width / 2 < x
    }).length
  }

  /** 보드 밖이면 놓을 자리 없음(놓으면 취소), 보드 안 칸 사이 틈이면 직전 자리를 유지한다. */
  function retarget(p: PointerDrag) {
    const r = scrollRef.current?.getBoundingClientRect()
    const inside = r && p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom
    if (p.kind === 'column') p.index = inside ? findColumnIndex(p.x, p.id) : null
    else p.target = inside ? (findTarget(p.x, p.y, p.id) ?? p.target) : null
  }

  function update() {
    const p = pointer.current
    if (!p?.active) return
    retarget(p)
    const at = { id: p.id, x: p.x, y: p.y, offsetX: p.offsetX, offsetY: p.offsetY, width: p.width }
    if (p.kind === 'column') setColumnDrag({ ...at, index: p.index })
    else setDrag({ ...at, target: p.target })
  }

  function activate() {
    const p = pointer.current
    if (!p || p.active) return
    p.active = true
    p.timer = null
    if (p.touch) p.element.setPointerCapture(p.pointerId)
    update()
  }

  // 끄는 동안: 가장자리에서 자동 스크롤, 터치 스크롤 막기
  const dragging = drag !== null || columnDrag !== null
  useEffect(() => {
    if (!dragging) return
    let frame = 0
    const tick = () => {
      const p = pointer.current
      const scroller = scrollRef.current
      if (p?.active && scroller) {
        // 가장자리에 가까울수록 빠르게 (한 프레임 최대 18px)
        const speed = (d: number) => (d < EDGE ? Math.min(18, Math.ceil(((EDGE - d) / EDGE) * 18)) : 0)
        const edge = (low: number, high: number, at: number) => (speed(at - low) > 0 ? -speed(at - low) : speed(high - at))
        const r = scroller.getBoundingClientRect()
        const inX = p.x >= r.left && p.x <= r.right
        const inY = p.y >= r.top && p.y <= r.bottom
        const dx = inY ? edge(r.left, r.right, p.x) : 0
        const dy = inX ? edge(r.top, r.bottom, p.y) : 0
        // 보드가 화면 아래로 이어지면 창도 함께 스크롤한다.
        const dw = edge(0, window.innerHeight, p.y)
        const before = [scroller.scrollLeft, scroller.scrollTop, window.scrollY]
        if (dx || dy) scroller.scrollBy(dx, dy)
        if (dw) window.scrollBy(0, dw)
        if (scroller.scrollLeft !== before[0] || scroller.scrollTop !== before[1] || window.scrollY !== before[2]) {
          const last = { target: p.target, index: p.index }
          retarget(p)
          if (!sameTarget(last.target, p.target) || last.index !== p.index) update()
        }
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    const blockScroll = (e: TouchEvent) => e.preventDefault()
    document.addEventListener('touchmove', blockScroll, { passive: false })
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('touchmove', blockScroll)
    }
  }, [dragging])

  function onPointerDown(event: PointerEvent<HTMLElement>, kind: PointerDrag['kind'], id: string) {
    if (event.button !== 0 || lift || columnLift) return
    const rect = event.currentTarget.getBoundingClientRect()
    const touch = event.pointerType === 'touch'
    pointer.current = {
      kind,
      id,
      pointerId: event.pointerId,
      touch,
      element: event.currentTarget,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      width: rect.width,
      active: false,
      timer: touch ? window.setTimeout(activate, LONG_PRESS_MS) : null,
      target: null,
      index: null,
    }
    if (!touch) event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const p = pointer.current
    if (!p || p.pointerId !== event.pointerId) return
    p.x = event.clientX
    p.y = event.clientY
    if (!p.active) {
      const distance = Math.hypot(p.x - p.startX, p.y - p.startY)
      if (p.touch) {
        // 길게 누르기 전에 움직이면 스크롤로 보고 끌기를 그만둔다.
        if (distance > 8) {
          if (p.timer) window.clearTimeout(p.timer)
          pointer.current = null
        }
        return
      }
      if (distance < DRAG_THRESHOLD) return
      activate()
      return
    }
    update()
  }

  function endPointer(event: PointerEvent<HTMLElement>, drop: boolean) {
    const p = pointer.current
    if (!p || p.pointerId !== event.pointerId) return
    if (p.timer) window.clearTimeout(p.timer)
    pointer.current = null
    if (!p.active) return
    if (p.kind === 'column') {
      setColumnDrag(null)
      if (drop && p.index !== null && p.index !== columns.findIndex((c) => c.id === p.id)) onMoveColumn?.(p.id, p.index)
      return
    }
    setDrag(null)
    // 끌기가 끝나면 이어서 오는 click(상세 열기)을 한 번 무시한다.
    suppressClick.current = true
    window.setTimeout(() => (suppressClick.current = false), 0)
    if (drop && p.target) finish(p.id, p.target)
  }

  function onCardKeyDown(event: KeyboardEvent<HTMLButtonElement>, card: KanbanCard) {
    if (!lift) {
      if (event.key !== ' ') return
      event.preventDefault()
      suppressClick.current = true
      const lane = laneKey(card, laneBy)
      const index = cellCards(card.status, lane).findIndex((c) => c.id === card.id)
      const t = { status: card.status, lane, index }
      setLift({ id: card.id, target: t })
      setAnnounce(`‘${card.title}’ 카드를 들었습니다. 지금 ${describe(t)}. 방향키로 옮기고 Space로 놓습니다. Esc는 취소입니다.`)
      return
    }
    if (lift.id !== card.id) return
    const t = lift.target
    const visibleColumns = columns.map((c) => c.id)
    let next: Target | null = null
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      const count = cellCards(t.status, t.lane).filter((c) => c.id !== card.id).length
      next = { ...t, index: Math.max(0, Math.min(count, t.index + (event.key === 'ArrowUp' ? -1 : 1))) }
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const at = visibleColumns.indexOf(t.status) + (event.key === 'ArrowLeft' ? -1 : 1)
      const status = visibleColumns[Math.max(0, Math.min(visibleColumns.length - 1, at))] ?? t.status
      const count = cellCards(status, t.lane).filter((c) => c.id !== card.id).length
      next = { status, lane: t.lane, index: Math.min(t.index, count) }
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      suppressClick.current = true
      setLift(null)
      focusAfterMove.current = card.id
      setAnnounce(`‘${card.title}’ 카드를 ${describe(t)}에 놓았습니다.`)
      finish(card.id, t)
      return
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setLift(null)
      setAnnounce('옮기기를 취소했습니다.')
      return
    } else {
      return
    }
    event.preventDefault()
    if (!sameTarget(next, t)) {
      setLift({ id: card.id, target: next })
      setAnnounce(describe(next))
    }
  }

  /** 열 손잡이: Space(또는 Enter)로 들고 ←→로 자리를 고른 뒤 Space로 놓는다. Esc는 취소. */
  function onGripKeyDown(event: KeyboardEvent<HTMLButtonElement>, column: BoardColumn) {
    const from = columns.findIndex((c) => c.id === column.id)
    const lifted = columnLift?.id === column.id ? columnLift : null
    if (!lifted) {
      if (event.key !== ' ' && event.key !== 'Enter') return
      event.preventDefault()
      setColumnLift({ id: column.id, index: from })
      setAnnounce(`‘${column.title}’ 열을 들었습니다. 지금 ${from + 1}번째 자리. 왼쪽·오른쪽 방향키로 옮기고 Space로 놓습니다. Esc는 취소입니다.`)
      return
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      const index = Math.max(0, Math.min(columns.length - 1, lifted.index + (event.key === 'ArrowLeft' ? -1 : 1)))
      if (index === lifted.index) return
      focusColumnGrip.current = column.id
      setColumnLift({ id: column.id, index })
      setAnnounce(`${index + 1}번째 자리`)
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      focusColumnGrip.current = column.id
      setColumnLift(null)
      setAnnounce(`‘${column.title}’ 열을 ${lifted.index + 1}번째 자리에 놓았습니다.`)
      if (lifted.index !== from) onMoveColumn?.(column.id, lifted.index)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      focusColumnGrip.current = column.id
      setColumnLift(null)
      setAnnounce('옮기기를 취소했습니다.')
    }
  }

  async function submitQuickAdd(event: FormEvent<HTMLFormElement>, status: string, lane: string) {
    event.preventDefault()
    const form = event.currentTarget
    const input = form.elements.namedItem('title') as HTMLInputElement
    const title = input.value.trim()
    if (!title) return
    const error = form.querySelector<HTMLElement>('[data-error]')
    // 저장을 기다리지 않고 바로 비워서 다음 제목을 이어 쓸 수 있게 한다. 실패하면 적던 제목을 돌려놓는다.
    input.value = ''
    if (error) error.hidden = true
    try {
      await onQuickAdd(status, lane, title)
    } catch (e) {
      if (!input.isConnected) return
      if (!input.value) input.value = title
      if (error) {
        error.hidden = false
        error.textContent = e instanceof Error ? e.message : '카드를 만들지 못했습니다.'
      }
    }
  }

  async function submitColumn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const input = form.elements.namedItem('title') as HTMLInputElement
    const error = form.querySelector<HTMLElement>('[data-error]')
    try {
      await onAddColumn?.(input.value)
      closeColumnForm()
    } catch (e) {
      if (!error) return
      error.hidden = false
      error.textContent = e instanceof Error ? e.message : '열을 추가하지 못했습니다.'
    }
  }

  const template = [
    ...shownColumns.map((c) => (collapsedColumns.has(c.id) ? 'var(--kb-col-collapsed)' : 'minmax(var(--kb-col-min), 1fr)')),
    ...(onAddColumn ? [addingColumn ? 'var(--kb-col-add-open)' : 'var(--kb-col-add)'] : []),
  ].join(' ')
  const dragged = drag ? byId.get(drag.id) : undefined
  const draggedColumn = columnDrag ? columnById.get(columnDrag.id) : undefined

  return (
    <section
      className={['kb-board', lanes.length > 0 && 'kb-board--lanes', (drag || columnDrag) && 'kb-board--dragging'].filter(Boolean).join(' ')}
      aria-label="칸반 보드"
    >
      <div ref={scrollRef} className="kb-board__scroll">
        <div className="kb-board__grid" style={{ gridTemplateColumns: template }}>
          {shownColumns.map((column) => {
            const collapsed = collapsedColumns.has(column.id)
            const total = totals[column.id] ?? 0
            const shown = cards.filter((c) => c.status === column.id).length
            const wip = wipState(total, column.wipLimit)
            return (
              <div
                key={column.id}
                data-col-id={column.id}
                className={[
                  'kb-col-head',
                  `kb-col-head--${wip}`,
                  collapsed && 'kb-col-head--collapsed',
                  onMoveColumn && 'kb-col-head--movable',
                  columnDrag?.id === column.id && 'kb-col--source',
                  columnLift?.id === column.id && 'kb-col-head--lifted',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onPointerDown={
                  onMoveColumn &&
                  ((e) => {
                    // 연필·접기 버튼을 누른 것은 끌기가 아니다.
                    if (!(e.target as HTMLElement).closest('button:not(.kb-col-head__grip)')) onPointerDown(e, 'column', column.id)
                  })
                }
                onPointerMove={onMoveColumn && onPointerMove}
                onPointerUp={onMoveColumn && ((e) => endPointer(e, true))}
                onPointerCancel={onMoveColumn && ((e) => endPointer(e, false))}
                onContextMenu={(e) => pointer.current && e.preventDefault()}
              >
                {onMoveColumn && !collapsed && (
                  <button
                    type="button"
                    className="kb-col-head__grip"
                    aria-label={`${column.title} 열 옮기기`}
                    aria-describedby={`${hintId}-col`}
                    aria-pressed={columnLift?.id === column.id ? true : undefined}
                    title="끌어서 열 옮기기"
                    onKeyDown={(e) => onGripKeyDown(e, column)}
                    onBlur={() => {
                      if (columnLift?.id === column.id && !focusColumnGrip.current) {
                        setColumnLift(null)
                        setAnnounce('옮기기를 취소했습니다.')
                      }
                    }}
                  >
                    <Icon name="grip" size={14} />
                  </button>
                )}
                {onEditColumn && !collapsed && (
                  <button
                    type="button"
                    className="kb-col-head__edit"
                    aria-label={`${column.title} 열 편집`}
                    title="열 이름 바꾸기·삭제"
                    onClick={() => onEditColumn(column.id)}
                  >
                    <Icon name="edit" size={14} />
                  </button>
                )}
                <button
                  type="button"
                  className="kb-col-head__toggle"
                  aria-expanded={!collapsed}
                  aria-label={`${column.title} 열 ${collapsed ? '펼치기' : '접기'}`}
                  onClick={() => onToggleColumn(column.id)}
                >
                  <Icon name={collapsed ? 'chevronRight' : 'chevronLeft'} size={14} />
                </button>
                <h2 className="kb-col-head__title">{column.title}</h2>
                <span className="kb-col-head__count erp-num" aria-label={shown === total ? `${total}장` : `${total}장 중 ${shown}장 보임`}>
                  {shown === total ? total : `${shown}/${total}`}
                </span>
                {column.wipLimit && !collapsed && (
                  <span className={`kb-wip kb-wip--${wip} erp-num`}>
                    {wip === 'over' && <Icon name="alert" size={12} />}
                    최대 {column.wipLimit}
                    {wip === 'over' && <span className="erp-visually-hidden">, 한도를 넘었습니다</span>}
                    {wip === 'full' && <span className="erp-visually-hidden">, 한도에 닿았습니다</span>}
                  </span>
                )}
              </div>
            )
          })}
          {onAddColumn && (
            <div className="kb-col-add">
              {addingColumn ? (
                <form className="kb-col-add__form" onSubmit={submitColumn}>
                  <label className="erp-visually-hidden" htmlFor={`${hintId}-column`}>
                    새 열 이름
                  </label>
                  <input
                    ref={columnInputRef}
                    id={`${hintId}-column`}
                    name="title"
                    className="erp-input kb-add__input"
                    placeholder="열 이름 입력 후 Enter"
                    maxLength={COLUMN_TITLE_MAX}
                    autoComplete="off"
                    onChange={(e) => {
                      const error = e.currentTarget.form?.querySelector<HTMLElement>('[data-error]')
                      if (error) error.hidden = true
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        e.preventDefault()
                        closeColumnForm()
                      }
                    }}
                    onBlur={(e) => {
                      if (!e.currentTarget.value.trim()) setAddingColumn(false)
                    }}
                  />
                  <p className="erp-field__error" data-error="" role="alert" hidden />
                </form>
              ) : (
                <button
                  ref={columnButtonRef}
                  type="button"
                  className="kb-col-add__open"
                  aria-label="열 추가"
                  title="열 추가"
                  onClick={() => setAddingColumn(true)}
                >
                  <Icon name="plus" size={16} />
                </button>
              )}
            </div>
          )}

          {rows.map((lane) => {
            const laneCollapsed = lanes.length > 0 && collapsedLanes.has(lane.key)
            const laneCount = cards.filter((c) => laneKey(c, laneBy) === lane.key).length
            return [
              lanes.length > 0 && (
                <div key={`lane:${lane.key}`} className="kb-lane-head">
                  <button
                    type="button"
                    className="kb-lane-head__toggle"
                    aria-expanded={!laneCollapsed}
                    onClick={() => onToggleLane(lane.key)}
                  >
                    <Icon name={laneCollapsed ? 'chevronRight' : 'chevronDown'} size={14} />
                    {laneBy === 'assignee' ? (
                      <Avatar name={lane.key || undefined} order={assigneeOrder} />
                    ) : (
                      <PriorityIcon priority={lane.key as KanbanCard['priority']} />
                    )}
                    <span className="kb-lane-head__title">{lane.title}</span>
                    <span className="kb-lane-head__count erp-num">{laneCount}장</span>
                  </button>
                </div>
              ),
              ...(laneCollapsed
                ? []
                : shownColumns.map((column) => {
                    const cellKey = `${column.id}|${lane.key}`
                    const collapsed = collapsedColumns.has(column.id)
                    const list = cellCards(column.id, lane.key)
                    const others = list.filter((c) => c.id !== movingId)
                    const isTarget = target?.status === column.id && target.lane === lane.key
                    const beforeId = isTarget ? (others[target.index]?.id ?? null) : null
                    const afterLast = isTarget && target.index >= others.length && others.length > 0 ? others[others.length - 1]?.id : null
                    const overLimit = wipState(totals[column.id] ?? 0, column.wipLimit) === 'over'
                    return (
                      <div
                        key={cellKey}
                        data-cell=""
                        data-status={column.id}
                        data-lane={lane.key}
                        data-title={column.title}
                        className={[
                          'kb-cell',
                          collapsed && 'kb-cell--collapsed',
                          overLimit && 'kb-cell--over',
                          columnDrag?.id === column.id && 'kb-col--source',
                          isTarget && (others.length === 0 || collapsed) && 'kb-cell--drop',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {!collapsed && (
                          <ol
                            className="kb-cell__list"
                            aria-label={lanes.length > 0 ? `${column.title} · ${lane.title}` : column.title}
                          >
                            {list.map((card) => {
                              const due = dueState(card, today, columns)
                              const done = Boolean(column.done)
                              const meta = priorityMeta[card.priority]
                              const label = [
                                `${card.id} ${card.title}`,
                                `우선순위 ${meta.label}`,
                                `담당 ${card.assignee ?? '없음'}`,
                                card.due ? `기한 ${shortDate(card.due)}${due?.text ? ` (${due.text})` : ''}` : '',
                                card.labels.length > 0 ? `꼬리표 ${card.labels.join(', ')}` : '',
                              ]
                                .filter(Boolean)
                                .join('. ')
                              return (
                                <li
                                  key={card.id}
                                  data-card-id={card.id}
                                  className={[
                                    'kb-item',
                                    beforeId === card.id && 'kb-item--drop-before',
                                    afterLast === card.id && 'kb-item--drop-after',
                                  ]
                                    .filter(Boolean)
                                    .join(' ')}
                                >
                                  <button
                                    type="button"
                                    className={[
                                      'kb-card',
                                      selectedId === card.id && 'kb-card--selected',
                                      drag?.id === card.id && 'kb-card--source',
                                      lift?.id === card.id && 'kb-card--lifted',
                                      due?.tone === 'overdue' && 'kb-card--overdue',
                                    ]
                                      .filter(Boolean)
                                      .join(' ')}
                                    aria-label={label}
                                    aria-describedby={hintId}
                                    aria-pressed={lift?.id === card.id ? true : undefined}
                                    onPointerDown={(e) => onPointerDown(e, 'card', card.id)}
                                    onPointerMove={onPointerMove}
                                    onPointerUp={(e) => endPointer(e, true)}
                                    onPointerCancel={(e) => endPointer(e, false)}
                                    onContextMenu={(e) => pointer.current && e.preventDefault()}
                                    onKeyDown={(e) => onCardKeyDown(e, card)}
                                    onKeyUp={(e) => {
                                      if (e.key === ' ' || e.key === 'Enter') window.setTimeout(() => (suppressClick.current = false), 0)
                                    }}
                                    onBlur={() => {
                                      if (lift?.id === card.id && !focusAfterMove.current) {
                                        setLift(null)
                                        setAnnounce('옮기기를 취소했습니다.')
                                      }
                                    }}
                                    onClick={() => {
                                      if (suppressClick.current) {
                                        suppressClick.current = false
                                        return
                                      }
                                      onOpenCard(card.id)
                                    }}
                                  >
                                    <CardBody card={card} done={done} due={due} labelOrder={labelOrder} assigneeOrder={assigneeOrder} />
                                  </button>
                                </li>
                              )
                            })}
                          </ol>
                        )}
                        {!collapsed &&
                          (adding === cellKey ? (
                            <form className="kb-add" onSubmit={(e) => submitQuickAdd(e, column.id, lane.key)}>
                              <label className="erp-visually-hidden" htmlFor={`${hintId}-${cellKey}`}>
                                {column.title}에 추가할 카드 제목
                              </label>
                              <input
                                ref={addInputRef}
                                id={`${hintId}-${cellKey}`}
                                name="title"
                                className="erp-input kb-add__input"
                                placeholder="제목 입력 후 Enter"
                                maxLength={100}
                                autoComplete="off"
                                onKeyDown={(e) => {
                                  if (e.key === 'Escape') {
                                    e.preventDefault()
                                    setAdding(null)
                                  }
                                }}
                                onBlur={(e) => {
                                  if (!e.currentTarget.value.trim()) setAdding(null)
                                }}
                              />
                              <p className="erp-field__error" data-error="" role="alert" hidden />
                            </form>
                          ) : (
                            <button type="button" className="kb-add__open" onClick={() => setAdding(cellKey)}>
                              <Icon name="plus" size={14} />
                              카드 추가
                              <span className="erp-visually-hidden">
                                {' '}
                                ({column.title}
                                {lanes.length > 0 ? ` · ${lane.title}` : ''})
                              </span>
                            </button>
                          ))}
                      </div>
                    )
                  })),
              // 열 추가 칸 아래는 비워 둔다 (격자 칸 수를 맞춘다).
              !laneCollapsed && onAddColumn && <div key={`spacer:${lane.key}`} aria-hidden="true" />,
            ]
          })}
        </div>
      </div>

      {drag && dragged && (
        <div
          className="kb-card kb-card--ghost"
          style={{ left: drag.x - drag.offsetX, top: drag.y - drag.offsetY, width: drag.width }}
          aria-hidden="true"
        >
          <CardBody
            card={dragged}
            done={Boolean(columnById.get(dragged.status)?.done)}
            due={dueState(dragged, today, columns)}
            labelOrder={labelOrder}
            assigneeOrder={assigneeOrder}
          />
        </div>
      )}

      {columnDrag && draggedColumn && (
        <div
          className="kb-col-head kb-col-ghost"
          style={{ left: columnDrag.x - columnDrag.offsetX, top: columnDrag.y - columnDrag.offsetY, width: columnDrag.width }}
          aria-hidden="true"
        >
          <Icon name="grip" size={14} />
          <span className="kb-col-head__title">{draggedColumn.title}</span>
          <span className="kb-col-head__count erp-num">{totals[draggedColumn.id] ?? 0}</span>
        </div>
      )}

      <p id={hintId} className="erp-visually-hidden">
        Enter로 카드를 열고, Space로 카드를 들어 방향키로 옮긴 뒤 Space로 놓습니다. Esc는 취소입니다.
      </p>
      <p id={`${hintId}-col`} className="erp-visually-hidden">
        Space로 열을 들어 왼쪽·오른쪽 방향키로 옮긴 뒤 Space로 놓습니다. Esc는 취소입니다.
      </p>
      <p className="erp-visually-hidden" aria-live="assertive">
        {announce}
      </p>
    </section>
  )
}
