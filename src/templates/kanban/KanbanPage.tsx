import { useMemo, useState } from 'react'
import { Button } from '../../ui-kit/Button'
import { formatNumber, toDateKey, uiText } from '../../ui-kit/locale'
import { Notice } from '../../ui-kit/Notice'
import { PageHeader } from '../../ui-kit/PageHeader'
import { StateView } from '../../ui-kit/StateView'
import { SearchInput, SegmentedFilter } from '../../ui-kit/Toolbar'
import {
  BoardError,
  boardLanes,
  cardPriorities,
  defaultColumns,
  hasDraftErrors,
  isSameMove,
  matchesCard,
  moveCard,
  moveColumn,
  normalizeDraft,
  priorityMeta,
  resolveBeforeId,
  validateCardDraft,
  validateColumnTitle,
  wipState,
  type BoardFilter,
  type LaneBy,
} from './board'
import { CardPanel } from './CardPanel'
import { CardSheet } from './CardSheet'
import { ColumnDialog } from './ColumnDialog'
import { Avatar, KanbanBoard, PriorityIcon, type BoardDrop } from './KanbanBoard'
import type { BoardColumn, CardDraft, CardMove, KanbanCard } from './types'

export interface BoardView extends BoardFilter {
  /** 줄(스윔레인) 나누기 */
  laneBy: LaneBy
}

export const defaultBoardView: BoardView = { keyword: '', assignees: [], label: '', laneBy: 'none' }

export interface KanbanPageProps {
  cards: KanbanCard[]
  /** 열(상태) 목록. 없으면 할 일 · 진행 중 · 검토 중 · 완료 */
  columns?: BoardColumn[]
  /** 꼬리표 순서(색 순서)와 선택지. 카드에만 있는 꼬리표(상세에서 새로 만든 것 등)는 뒤에 붙는다. */
  labels?: string[]
  /** 담당자·검수자 선택지. 없으면 카드에 나온 담당자 이름 */
  assignees?: string[]
  /** 상세 서랍에 열린 카드. 주소(URL)와 연결하려면 바깥에서 관리한다. */
  selectedCardId: string | null
  onSelectCard: (id: string | null) => void
  /** 새 카드 저장 (서랍의 ‘카드 추가’와 열 아래 빠른 추가) */
  onCreateCard: (draft: CardDraft) => string | void | Promise<string | void>
  /** 카드 내용 수정 */
  onUpdateCard: (id: string, changes: Partial<CardDraft>) => void | Promise<void>
  /** 끌어서(또는 키보드로) 옮기기. 예외 메시지는 오류로 보여주고 카드를 원래 자리로 돌린다. */
  onMoveCard: (id: string, move: CardMove) => void | Promise<void>
  onDeleteCard?: (id: string) => void | Promise<void>
  /** 열 추가 (열 머리 오른쪽 끝의 + 버튼). 새 열을 columns에 넣어 다시 넘긴다. 없으면 버튼을 숨긴다. */
  onCreateColumn?: (title: string) => void | Promise<void>
  /** 열 이름 바꾸기 (열 머리의 연필 버튼). 없으면 이름 바꾸기를 숨긴다. */
  onRenameColumn?: (id: string, title: string) => void | Promise<void>
  /** 열 삭제. 그 열의 카드는 moveTo 열 맨 끝으로 옮긴다(removeColumn). 카드가 없으면 moveTo는 null. 없으면 삭제를 숨긴다. */
  onDeleteColumn?: (id: string, moveTo: string | null) => void | Promise<void>
  /** 열 순서 바꾸기 (열 머리를 끌거나 손잡이에서 Space·←→). index는 옮긴 뒤 자리(0이 맨 왼쪽). 없으면 옮길 수 없다. */
  onMoveColumn?: (id: string, index: number) => void | Promise<void>
  /** 기준일 'YYYY-MM-DD' (기한 판정). 기본값: 오늘 */
  today?: string
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  initialView?: Partial<BoardView>
  onViewChange?: (view: BoardView) => void
  title?: string
}

const laneOptions: { value: LaneBy; label: string }[] = [
  { value: 'none', label: '없음' },
  { value: 'assignee', label: '담당자' },
  { value: 'priority', label: '우선순위' },
]

type Message = { tone: 'success' | 'warning' | 'danger'; text: string }

/** 칸반 보드: 상태별 열에 카드를 두고 끌어서 옮긴다. 담당자·우선순위별 줄, 검색·필터, 빠른 추가, 상세 서랍. */
export function KanbanPage({
  cards,
  columns = defaultColumns,
  labels: labelsProp,
  assignees: assigneesProp,
  selectedCardId,
  onSelectCard,
  onCreateCard,
  onUpdateCard,
  onMoveCard,
  onDeleteCard,
  onCreateColumn,
  onRenameColumn,
  onDeleteColumn,
  onMoveColumn,
  today: todayProp,
  loading,
  error,
  onRetry,
  initialView,
  onViewChange,
  title = '칸반 보드',
}: KanbanPageProps) {
  const [view, setView] = useState<BoardView>(() => ({ ...defaultBoardView, ...initialView }))
  const [fallbackToday] = useState(() => toDateKey(new Date()))
  const today = todayProp ?? fallbackToday
  const [collapsedColumns, setCollapsedColumns] = useState<Set<string>>(() => new Set())
  const [collapsedLanes, setCollapsedLanes] = useState<Set<string>>(() => new Set())
  const [creating, setCreating] = useState<Partial<CardDraft> | null>(null)
  const [pending, setPending] = useState<Record<string, CardMove>>({})
  const [message, setMessage] = useState<Message | null>(null)
  const [editingColumn, setEditingColumn] = useState<string | null>(null)
  // 열을 옮긴 순서를 저장이 끝날 때까지 먼저 보여준다. 실패하면 지워서 원래 순서로 돌아간다.
  const [pendingColumns, setPendingColumns] = useState<BoardColumn[] | null>(null)

  const labels = useMemo(() => [...new Set([...(labelsProp ?? []), ...cards.flatMap((c) => c.labels)])], [labelsProp, cards])
  const assignees = useMemo(
    () => assigneesProp ?? [...new Set(cards.flatMap((c) => (c.assignee ? [c.assignee] : [])))].sort((a, b) => a.localeCompare(b, 'ko')),
    [assigneesProp, cards],
  )

  // 저장을 기다리는 동안 옮긴 자리에 먼저 보여준다. 실패하면 pending을 지워 원래 자리로 돌아간다.
  let shown = cards
  for (const [id, move] of Object.entries(pending)) {
    const card = shown.find((c) => c.id === id)
    if (card) shown = moveCard(shown, id, move, { at: card.updatedAt ?? '' })
  }
  const filtered = Boolean(view.keyword.trim() || view.assignees.length > 0 || view.label)
  const visible = shown.filter((c) => matchesCard(c, view))
  const totals = Object.fromEntries(columns.map((c) => [c.id, shown.filter((card) => card.status === c.id).length]))
  const lanes = boardLanes(filtered ? visible : shown, view.laneBy, assignees)

  function updateView(patch: Partial<BoardView>) {
    const next = { ...view, ...patch }
    setView(next)
    onViewChange?.(next)
  }

  const toggle = (set: (fn: (prev: Set<string>) => Set<string>) => void) => (key: string) =>
    set((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  async function drop(id: string, d: BoardDrop) {
    const lane = view.laneBy === 'none' ? undefined : lanes.find((l) => l.key === d.lane)
    const move: CardMove = {
      status: d.status,
      beforeId: resolveBeforeId(shown, id, d.status, d.beforeId, d.afterId),
      ...(lane ? { patch: lane.patch } : {}),
    }
    if (isSameMove(shown, id, move)) return
    const card = shown.find((c) => c.id === id)
    // 담당자 줄에 놓아 담당자가 검수자와 같아지는 경우처럼, 옮긴 결과가 규칙에 어긋나면 옮기지 않는다.
    const problem = card && move.patch ? Object.values(validateCardDraft(normalizeDraft({ ...card, ...move.patch }), columns))[0] : undefined
    if (problem) {
      setMessage({ tone: 'danger', text: `‘${card?.title ?? id}’ 카드를 옮기지 못했습니다. ${problem}` })
      return
    }
    const column = columns.find((c) => c.id === move.status)
    const entering = card?.status !== move.status
    setPending((p) => ({ ...p, [id]: move }))
    setMessage(null)
    try {
      await onMoveCard(id, move)
      if (entering && column && wipState((totals[column.id] ?? 0) + 1, column.wipLimit) === 'over') {
        setMessage({
          tone: 'warning',
          text: `‘${column.title}’ 열의 카드가 한도 ${column.wipLimit}장을 넘었습니다. 지금 하던 일을 먼저 끝내거나 다른 열로 옮겨 보세요.`,
        })
      }
    } catch (e) {
      setMessage({ tone: 'danger', text: `‘${card?.title ?? id}’ 카드를 옮기지 못했습니다. ${e instanceof Error ? e.message : ''}`.trim() })
    } finally {
      // 같은 카드를 이어서 옮겼다면(키보드 연속 입력) 마지막 값이 남도록 내가 넣은 값일 때만 지운다.
      setPending((p) => {
        if (p[id] !== move) return p
        const rest = { ...p }
        delete rest[id]
        return rest
      })
    }
  }

  async function quickAdd(status: string, laneValue: string, titleText: string) {
    const lane = view.laneBy === 'none' ? undefined : lanes.find((l) => l.key === laneValue)
    const draft: CardDraft = { title: titleText, status, priority: 'medium', labels: [], due: null, ...lane?.patch }
    const errors = validateCardDraft(draft, columns)
    if (hasDraftErrors(errors)) throw new BoardError(Object.values(errors)[0])
    await onCreateCard(normalizeDraft(draft))
  }

  async function createColumn(titleText: string) {
    const problem = validateColumnTitle(columns, titleText)
    if (problem) throw new BoardError(problem)
    await onCreateColumn?.(titleText.trim())
    setMessage({ tone: 'success', text: `‘${titleText.trim()}’ 열을 추가했습니다.` })
  }

  async function renameColumn(id: string, titleText: string) {
    const before = columns.find((c) => c.id === id)?.title ?? id
    await onRenameColumn?.(id, titleText)
    setEditingColumn(null)
    setMessage({ tone: 'success', text: `열 이름을 바꿨습니다: ‘${before}’ → ‘${titleText}’` })
  }

  async function deleteColumn(id: string, moveTo: string | null) {
    const title = columns.find((c) => c.id === id)?.title ?? id
    const count = cards.filter((c) => c.status === id).length
    const target = columns.find((c) => c.id === moveTo)
    await onDeleteColumn?.(id, moveTo)
    setEditingColumn(null)
    setMessage({
      tone: 'success',
      text: count > 0 && target ? `‘${title}’ 열을 삭제하고 카드 ${count}장을 ‘${target.title}’ 열로 옮겼습니다.` : `‘${title}’ 열을 삭제했습니다.`,
    })
  }

  async function reorderColumn(id: string, index: number) {
    const next = moveColumn(columns, id, index)
    if (next.every((c, i) => c.id === columns[i]?.id)) return
    setPendingColumns(next)
    setMessage(null)
    try {
      await onMoveColumn?.(id, index)
    } catch (e) {
      const title = columns.find((c) => c.id === id)?.title ?? id
      setMessage({ tone: 'danger', text: `‘${title}’ 열을 옮기지 못했습니다. ${e instanceof Error ? e.message : ''}`.trim() })
    } finally {
      setPendingColumns((p) => (p === next ? null : p))
    }
  }

  const editing = editingColumn ? columns.find((c) => c.id === editingColumn) : undefined

  const selected = selectedCardId ? cards.find((c) => c.id === selectedCardId) : undefined
  const closePanel = () => {
    setCreating(null)
    if (selectedCardId) onSelectCard(null)
  }

  const header = (
    <PageHeader
      title={title}
      description="카드를 끌어 다른 열로 옮기면 상태가 바뀝니다. 카드를 누르면 자세한 내용을 고칠 수 있습니다."
      actions={
        !loading &&
        !error && (
          <Button variant="primary" icon="plus" onClick={() => setCreating({})}>
            카드 추가
          </Button>
        )
      }
    />
  )

  if (loading || error) {
    return (
      <div className="erp-page">
        {header}
        <div className="erp-panel">
          {loading ? <StateView kind="loading" /> : <StateView kind="error" description={error} onRetry={onRetry} />}
        </div>
      </div>
    )
  }

  let panel = null
  if (creating) {
    panel = (
      <CardSheet label="카드 추가" onClose={closePanel}>
        <CardPanel
          key="new"
          initial={creating}
          columns={columns}
          assignees={assignees}
          labels={labels}
          today={today}
          onClose={closePanel}
          onSave={async (draft) => {
            await onCreateCard(draft)
            setCreating(null)
            setMessage({ tone: 'success', text: `‘${draft.title}’ 카드를 추가했습니다.` })
          }}
        />
      </CardSheet>
    )
  } else if (selected) {
    panel = (
      <CardSheet label="카드 상세" onClose={closePanel}>
        <CardPanel
          key={selected.id}
          card={selected}
          columns={columns}
          assignees={assignees}
          labels={labels}
          today={today}
          onClose={closePanel}
          onSave={async (draft) => {
            await onUpdateCard(selected.id, draft)
            onSelectCard(null)
            setMessage({ tone: 'success', text: `‘${draft.title}’ 카드를 저장했습니다.` })
          }}
          onDelete={
            onDeleteCard &&
            (async () => {
              await onDeleteCard(selected.id)
              onSelectCard(null)
              setMessage({ tone: 'success', text: `‘${selected.title}’ 카드를 삭제했습니다.` })
            })
          }
        />
      </CardSheet>
    )
  }

  return (
    <div className="erp-page kb-page">
      {header}

      {message && (
        <Notice key={message.text} tone={message.tone} live onDismiss={() => setMessage(null)}>
          {message.text}
        </Notice>
      )}

      <div className="kb-toolbar" role="search" aria-label="카드 검색">
        <SearchInput label="카드 제목·번호·꼬리표 검색" value={view.keyword} onChange={(keyword) => updateView({ keyword })} placeholder="제목·번호·꼬리표 검색" />
        {assignees.length > 0 && (
          <div className="kb-people" role="group" aria-label="담당자로 거르기">
            {assignees.map((a) => {
              const on = view.assignees.includes(a)
              return (
                <button
                  key={a}
                  type="button"
                  className="kb-people__item"
                  aria-pressed={on}
                  title={a}
                  onClick={() => updateView({ assignees: on ? view.assignees.filter((x) => x !== a) : [...view.assignees, a] })}
                >
                  <Avatar name={a} order={assignees} />
                  <span className="erp-visually-hidden">{a}</span>
                </button>
              )
            })}
          </div>
        )}
        {labels.length > 0 && (
          <label className="kb-toolbar__select">
            <span className="erp-visually-hidden">꼬리표</span>
            <select className="erp-select" value={view.label} onChange={(e) => updateView({ label: e.target.value })}>
              <option value="">꼬리표 전체</option>
              {labels.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        )}
        {filtered && (
          <Button size="sm" variant="ghost" icon="x" onClick={() => updateView({ keyword: '', assignees: [], label: '' })}>
            {uiText.resetFilters}
          </Button>
        )}
      </div>

      <div className="kb-viewbar">
        <span className="kb-viewbar__label" aria-hidden="true">
          줄 나누기
        </span>
        <SegmentedFilter label="줄 나누기" value={view.laneBy} onChange={(laneBy) => updateView({ laneBy })} options={laneOptions} />
        <p className="kb-viewbar__count erp-num" aria-live="polite">
          {filtered ? `카드 ${formatNumber(shown.length)}장 중 ${formatNumber(visible.length)}장` : `카드 ${formatNumber(shown.length)}장`}
        </p>
        <ul className="kb-legend" aria-label="우선순위 표시">
          {cardPriorities.map((p) => (
            <li key={p}>
              <PriorityIcon priority={p} />
              <span aria-hidden="true">{priorityMeta[p].label}</span>
            </li>
          ))}
        </ul>
      </div>

      {cards.length === 0 ? (
        <div className="erp-panel">
          <StateView
            kind="empty"
            title="아직 카드가 없습니다"
            description="카드를 추가하면 열에 나타나고, 끌어서 상태를 바꿀 수 있습니다."
            action={
              <Button variant="primary" icon="plus" onClick={() => setCreating({})}>
                카드 추가
              </Button>
            }
          />
        </div>
      ) : filtered && visible.length === 0 ? (
        <div className="erp-panel">
          <StateView
            kind="no-results"
            onResetFilters={() => updateView({ keyword: '', assignees: [], label: '' })}
            description={uiText.noResultsDescription}
          />
        </div>
      ) : (
        <KanbanBoard
          columns={pendingColumns ?? columns}
          cards={visible}
          totals={totals}
          lanes={lanes}
          laneBy={view.laneBy}
          collapsedColumns={collapsedColumns}
          onToggleColumn={toggle(setCollapsedColumns)}
          collapsedLanes={collapsedLanes}
          onToggleLane={toggle(setCollapsedLanes)}
          selectedId={selected?.id ?? null}
          labelOrder={labels}
          assigneeOrder={assignees}
          today={today}
          onOpenCard={(id) => {
            setCreating(null)
            onSelectCard(id)
          }}
          onDrop={drop}
          onQuickAdd={quickAdd}
          onAddColumn={onCreateColumn ? createColumn : undefined}
          onEditColumn={onRenameColumn || onDeleteColumn ? setEditingColumn : undefined}
          onMoveColumn={onMoveColumn ? reorderColumn : undefined}
        />
      )}
      {panel}
      {editing && (
        <ColumnDialog
          key={editing.id}
          column={editing}
          columns={columns}
          cardCount={cards.filter((c) => c.status === editing.id).length}
          onClose={() => setEditingColumn(null)}
          onRename={onRenameColumn && ((titleText) => renameColumn(editing.id, titleText))}
          onDelete={onDeleteColumn && ((moveTo) => deleteColumn(editing.id, moveTo))}
        />
      )}
    </div>
  )
}
