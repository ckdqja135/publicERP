import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { Icon } from '../../ui-kit/Icon'
import { addDaysToKey } from '../../ui-kit/locale'
import { StatusBadge } from '../../ui-kit/StatusBadge'
import { durationDays, isOverdue, resizeDates, shiftDates, taskDates, taskStatusMeta, type TaskDates, type TaskGroup } from './schedule'
import { dayOffset, dayWidth, shortDate, timelineScale, type TimelineRange, type TimelineZoom } from './timeline'
import type { ScheduleTask } from './types'

/** 행 높이(px). 화살표 위치 계산에 쓰므로 CSS의 --gnt-row와 같아야 한다. */
export const ROW_HEIGHT = 40
/** 이만큼(px) 움직여야 끌기로 본다. 그보다 작으면 누르기(상세 열기)다. */
const DRAG_THRESHOLD = 4
/** 날짜 미정 작업을 타임라인에서 누르면 잡히는 기본 기간(일) */
const NEW_SPAN = 5

export type GanttRow = { kind: 'group'; group: TaskGroup; collapsed: boolean } | { kind: 'task'; task: ScheduleTask }

export interface GanttChartProps {
  rows: GanttRow[]
  range: TimelineRange
  zoom: TimelineZoom
  today: string
  selectedId: string | null
  /** 목록을 작업 이름만 남기고 접는다 (막대 옆에 이름을 적는다) */
  listCollapsed: boolean
  /** 저장 중인 날짜 (응답을 기다리는 동안 막대를 새 위치에 둔다) */
  pending: Record<string, TaskDates>
  /** ‘선행 작업보다 먼저 시작’인 관계: `${작업}<${선행 작업}` */
  conflicts: Set<string>
  onToggleGroup: (name: string) => void
  onAddToGroup?: (name: string) => void
  onOpenTask: (id: string) => void
  onChangeDates: (id: string, dates: TaskDates) => void
  /** 값이 바뀔 때마다 오늘이 보이도록 스크롤한다 */
  todayRequest: number
}

interface DragState {
  id: string
  mode: 'move' | 'start' | 'end'
  pointerX: number
  origin: TaskDates
  dates: TaskDates
  moved: boolean
}

const range = (d: TaskDates) => `${shortDate(d.start)} ~ ${shortDate(d.end)}`

/**
 * 왼쪽 작업 목록 + 오른쪽 타임라인.
 * - 막대를 끌면 기간째 옮기고, 양 끝을 끌면 시작일·종료일을 바꾼다 (하루 단위로 맞춘다).
 * - 키보드: 막대에서 ← → 하루씩 옮기기, Shift + ← → 종료일 바꾸기, Enter 상세 열기.
 * - 선행 작업은 화살표로 잇고, 선행 작업이 끝나기 전에 시작하면 화살표를 경고 색으로 그린다.
 */
export function GanttChart({
  rows,
  range: timeline,
  zoom,
  today,
  selectedId,
  listCollapsed,
  pending,
  conflicts,
  onToggleGroup,
  onAddToGroup,
  onOpenTask,
  onChangeDates,
  todayRequest,
}: GanttChartProps) {
  const dw = dayWidth(zoom)
  const width = timeline.days * dw
  const scale = timelineScale(timeline, zoom, today)
  const scrollRef = useRef<HTMLDivElement>(null)
  const cornerRef = useRef<HTMLDivElement>(null)
  const suppressClick = useRef(false)
  const [drag, setDrag] = useState<DragState | null>(null)
  const [ghost, setGhost] = useState<{ id: string; day: number } | null>(null)
  const [announce, setAnnounce] = useState('')
  const hintId = useId()
  const markerId = useId()
  const todayX = (dayOffset(timeline, today) + 0.5) * dw

  // 처음 열 때, ‘오늘’을 누를 때, 보기 단위를 바꿀 때 오늘이 왼쪽 1/3쯤 오게 스크롤한다.
  useLayoutEffect(() => {
    const scroller = scrollRef.current
    if (!scroller) return
    const list = cornerRef.current?.offsetWidth ?? 0
    scroller.scrollLeft = Math.max(0, todayX - (scroller.clientWidth - list) / 3)
  }, [todayRequest, zoom, todayX])

  /** 화면에 그릴 날짜: 끄는 중 → 저장 중 → 저장된 값 */
  const shownDates = (task: ScheduleTask): TaskDates | null =>
    drag?.id === task.id ? drag.dates : (pending[task.id] ?? taskDates(task))

  function startDrag(event: PointerEvent<HTMLButtonElement>, task: ScheduleTask, dates: TaskDates) {
    if (event.button !== 0) return
    const edge = (event.target as HTMLElement).dataset.edge
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({
      id: task.id,
      mode: edge === 'start' || edge === 'end' ? edge : 'move',
      pointerX: event.clientX,
      origin: dates,
      dates,
      moved: false,
    })
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>, task: ScheduleTask) {
    if (!drag || drag.id !== task.id) return
    const dx = event.clientX - drag.pointerX
    const moved = drag.moved || Math.abs(dx) >= DRAG_THRESHOLD
    const days = Math.round(dx / dw)
    const dates = drag.mode === 'move' ? shiftDates(drag.origin, days) : resizeDates(drag.origin, drag.mode, days, task.milestone)
    if (moved !== drag.moved || dates.start !== drag.dates.start || dates.end !== drag.dates.end) setDrag({ ...drag, moved, dates })
  }

  function endDrag(task: ScheduleTask) {
    if (!drag || drag.id !== task.id) return
    setDrag(null)
    if (!drag.moved) return
    // 끌기가 끝나면 이어서 오는 click(상세 열기)을 한 번 무시한다.
    suppressClick.current = true
    if (drag.dates.start !== drag.origin.start || drag.dates.end !== drag.origin.end) onChangeDates(task.id, drag.dates)
  }

  function onBarKeyDown(event: KeyboardEvent<HTMLButtonElement>, task: ScheduleTask, dates: TaskDates) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    const next = event.shiftKey ? resizeDates(dates, 'end', step, task.milestone) : shiftDates(dates, step)
    onChangeDates(task.id, next)
    setAnnounce(`${task.title}: ${range(next)}, ${durationDays(next)}일`)
  }

  const visibleTasks = new Map<string, { row: number; dates: TaskDates }>()
  rows.forEach((row, i) => {
    if (row.kind !== 'task') return
    const dates = shownDates(row.task)
    if (dates) visibleTasks.set(row.task.id, { row: i, dates })
  })
  const xOf = (key: string) => dayOffset(timeline, key) * dw

  const arrows = rows.flatMap((row) => {
    if (row.kind !== 'task') return []
    const to = visibleTasks.get(row.task.id)
    if (!to) return []
    return row.task.dependsOn.flatMap((depId) => {
      const from = visibleTasks.get(depId)
      if (!from) return []
      const sx = xOf(from.dates.end) + dw - 1
      const sy = from.row * ROW_HEIGHT + ROW_HEIGHT / 2
      const ex = xOf(to.dates.start) + 1
      const ey = to.row * ROW_HEIGHT + ROW_HEIGHT / 2
      const turn = sx + 8
      // 다음 작업의 시작이 충분히 뒤면 ㄱ자로, 아니면 두 행 사이로 돌아 들어간다.
      const d =
        ex - turn >= 8
          ? `M${sx},${sy}H${turn}V${ey}H${ex}`
          : `M${sx},${sy}H${turn}V${(sy + ey) / 2}H${ex - 10}V${ey}H${ex}`
      const key = `${row.task.id}<${depId}`
      // 고른 작업에 이어진 화살표는 진하게 그려 관계를 따라가기 쉽게 한다.
      const kind = conflicts.has(key) ? 'conflict' : selectedId === row.task.id || selectedId === depId ? 'active' : 'normal'
      return [{ key, d, kind }]
    })
  })

  const style = {
    '--gnt-day': `${dw}px`,
    '--gnt-width': `${width}px`,
    '--gnt-row': `${ROW_HEIGHT}px`,
  } as CSSProperties

  return (
    <div className={`gnt gnt--${zoom}${listCollapsed ? ' gnt--collapsed' : ''}${drag?.moved ? ' gnt--dragging' : ''}`} style={style}>
      <div ref={scrollRef} className="gnt__scroll">
        <div className="gnt__canvas">
          <div className="gnt__head">
            <div ref={cornerRef} className="gnt__corner">
              <span>작업</span>
              <span className="gnt__col-assignee">담당</span>
              <span className="gnt__col-status">상태</span>
            </div>
            <div className="gnt__scale" aria-hidden="true">
              <div className="gnt__scale-row">
                {scale.top.map((c) => (
                  <span key={c.key} style={{ left: c.offset * dw, width: c.span * dw }}>
                    <span className="gnt__scale-sticky">{c.label}</span>
                  </span>
                ))}
              </div>
              <div className="gnt__scale-row gnt__scale-row--bottom">
                {scale.bottom.map((c) => (
                  <span
                    key={c.key}
                    className={[c.weekend && 'gnt__weekend', c.today && 'gnt__scale-today'].filter(Boolean).join(' ') || undefined}
                    style={{ left: c.offset * dw, width: c.span * dw }}
                  >
                    <span className="gnt__scale-label">{c.label}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="gnt__body" style={{ height: rows.length * ROW_HEIGHT }}>
            <div className="gnt__bg" aria-hidden="true">
              {scale.bottom.map((c) => (
                <span key={c.key} className={c.weekend ? 'gnt__line gnt__weekend' : 'gnt__line'} style={{ left: c.offset * dw, width: c.span * dw }} />
              ))}
              <span className="gnt__today" style={{ left: todayX }} />
            </div>

            {rows.map((row) => {
              if (row.kind === 'group') {
                const { group, collapsed } = row
                const dated = group.start && group.end ? { start: group.start, end: group.end } : null
                return (
                  <div key={`g-${group.name}`} className="gnt__row gnt__row--group">
                    <div className="gnt__cell">
                      <button type="button" className="gnt-group" aria-expanded={!collapsed} onClick={() => onToggleGroup(group.name)}>
                        <Icon name={collapsed ? 'chevronRight' : 'chevronDown'} size={14} />
                        <span className="gnt-group__name">{group.name}</span>
                        <span className="gnt-group__count erp-num">
                          {group.done}/{group.tasks.length}
                          <span className="erp-visually-hidden"> 완료</span>
                        </span>
                      </button>
                      {onAddToGroup && (
                        <button type="button" className="gnt-group__add" aria-label={`${group.name}에 작업 추가`} title={`${group.name}에 작업 추가`} onClick={() => onAddToGroup(group.name)}>
                          <Icon name="plus" size={14} />
                        </button>
                      )}
                    </div>
                    <div className="gnt__lane" aria-hidden="true">
                      {dated && (
                        <span className="gnt-summary" style={{ left: xOf(dated.start), width: durationDays(dated) * dw }}>
                          <span style={{ width: `${group.tasks.length ? (group.done / group.tasks.length) * 100 : 0}%` }} />
                        </span>
                      )}
                    </div>
                  </div>
                )
              }

              const { task } = row
              const dates = shownDates(task)
              const overdue = isOverdue(task, today)
              const meta = taskStatusMeta[task.status]
              const selected = task.id === selectedId
              const dragging = drag?.id === task.id && drag.moved
              const saving = Boolean(pending[task.id]) && !dragging
              const barLabel = dates
                ? `${task.title}, ${task.milestone ? `마일스톤 ${shortDate(dates.start)}` : `${range(dates)} ${durationDays(dates)}일`}, ${meta.label}${overdue ? ', 지연' : ''}`
                : ''
              return (
                <div key={task.id} className={selected ? 'gnt__row gnt__row--selected' : 'gnt__row'}>
                  <div className="gnt__cell">
                    <button type="button" className="gnt-task" aria-current={selected || undefined} onClick={() => onOpenTask(task.id)}>
                      {task.milestone && <Icon name="diamond" size={12} className="gnt-task__milestone" />}
                      <span className="gnt-task__title">{task.title}</span>
                      <span className="gnt-task__id erp-mono">{task.id}</span>
                    </button>
                    <span className="gnt__col-assignee gnt-task__assignee">{task.assignee ?? '—'}</span>
                    <span className="gnt__col-status">
                      {overdue ? <StatusBadge tone="danger" label="지연" /> : <StatusBadge tone={meta.tone} label={meta.label} />}
                    </span>
                  </div>
                  {dates ? (
                    <div className="gnt__lane">
                      <button
                        type="button"
                        className={[
                          'gnt-bar',
                          `gnt-bar--${task.status}`,
                          task.milestone && 'gnt-bar--milestone',
                          overdue && 'gnt-bar--overdue',
                          selected && 'gnt-bar--selected',
                          dragging && 'gnt-bar--dragging',
                          saving && 'gnt-bar--saving',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        style={
                          task.milestone
                            ? { left: xOf(dates.start) + dw / 2 }
                            : { left: xOf(dates.start), width: durationDays(dates) * dw }
                        }
                        aria-label={barLabel}
                        aria-describedby={hintId}
                        onPointerDown={(e) => startDrag(e, task, dates)}
                        onPointerMove={(e) => moveDrag(e, task)}
                        onPointerUp={() => endDrag(task)}
                        onPointerCancel={() => setDrag(null)}
                        onKeyDown={(e) => onBarKeyDown(e, task, dates)}
                        onClick={() => {
                          if (suppressClick.current) {
                            suppressClick.current = false
                            return
                          }
                          onOpenTask(task.id)
                        }}
                      >
                        {!task.milestone && <span className="gnt-bar__handle gnt-bar__handle--start" data-edge="start" />}
                        {task.status === 'done' && !task.milestone && durationDays(dates) * dw >= 28 && <Icon name="check" size={12} />}
                        {!task.milestone && <span className="gnt-bar__handle gnt-bar__handle--end" data-edge="end" />}
                        <span className="gnt-bar__dates erp-num" aria-hidden="true">
                          {task.milestone ? shortDate(dates.start) : `${range(dates)} · ${durationDays(dates)}일`}
                        </span>
                      </button>
                      {overdue && (
                        <span className="gnt-bar__alert" style={{ left: xOf(dates.end) + dw + 12 }} aria-hidden="true">
                          <Icon name="alert" size={13} />
                        </span>
                      )}
                      <span
                        className="gnt-bar__label"
                        // 화살표는 막대 끝에서 8px 뒤에 꺾이므로 그 뒤에 둔다.
                        style={{ left: xOf(dates.end) + dw + (overdue ? 30 : 14) }}
                        aria-hidden="true"
                      >
                        {task.title}
                      </span>
                    </div>
                  ) : (
                    <div
                      className="gnt__lane gnt__lane--undated"
                      onPointerMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect()
                        setGhost({ id: task.id, day: Math.max(0, Math.floor((e.clientX - rect.left) / dw)) })
                      }}
                      onPointerLeave={() => setGhost(null)}
                      onClick={() => {
                        if (ghost?.id !== task.id) return
                        const start = addDaysToKey(timeline.start, ghost.day)
                        onChangeDates(task.id, { start, end: addDaysToKey(start, task.milestone ? 0 : NEW_SPAN - 1) })
                      }}
                    >
                      {ghost?.id === task.id ? (
                        <span
                          className="gnt-ghost"
                          style={{ left: ghost.day * dw, width: (task.milestone ? 1 : NEW_SPAN) * dw }}
                          aria-hidden="true"
                        >
                          <span>눌러서 일정 정하기</span>
                        </span>
                      ) : (
                        <span className="gnt-undated" style={{ left: todayX + 10 }} aria-hidden="true">
                          날짜 미정
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )
            })}

            <svg className="gnt__arrows" width={width} height={rows.length * ROW_HEIGHT} aria-hidden="true">
              <defs>
                <marker id={`${markerId}-a`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
                  <path d="M0,0L8,4L0,8Z" className="gnt__arrowhead" />
                </marker>
                <marker id={`${markerId}-active`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
                  <path d="M0,0L8,4L0,8Z" className="gnt__arrowhead gnt__arrowhead--active" />
                </marker>
                <marker id={`${markerId}-conflict`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
                  <path d="M0,0L8,4L0,8Z" className="gnt__arrowhead gnt__arrowhead--conflict" />
                </marker>
              </defs>
              {/* 진한 화살표가 위에 오도록 보통 → 고른 작업 → 충돌 순서로 그린다 */}
              {(['normal', 'active', 'conflict'] as const).flatMap((kind) =>
                arrows
                  .filter((a) => a.kind === kind)
                  .map((a) => (
                    <path
                      key={a.key}
                      d={a.d}
                      className={kind === 'normal' ? 'gnt__arrow' : `gnt__arrow gnt__arrow--${kind}`}
                      markerEnd={`url(#${markerId}-${kind === 'normal' ? 'a' : kind})`}
                    />
                  )),
              )}
            </svg>
          </div>
        </div>
      </div>
      <p id={hintId} className="erp-visually-hidden">
        왼쪽·오른쪽 화살표 키로 하루씩 옮기고, Shift와 함께 누르면 종료일을 바꿉니다. Enter를 누르면 상세를 엽니다.
      </p>
      <p className="erp-visually-hidden" aria-live="polite">
        {announce}
      </p>
    </div>
  )
}
