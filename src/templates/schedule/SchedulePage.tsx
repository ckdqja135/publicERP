import { useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Button } from '../../ui-kit/Button'
import { Icon } from '../../ui-kit/Icon'
import { toDateKey, uiText } from '../../ui-kit/locale'
import { Notice } from '../../ui-kit/Notice'
import { PageHeader } from '../../ui-kit/PageHeader'
import { StateView } from '../../ui-kit/StateView'
import { SearchInput, SegmentedFilter } from '../../ui-kit/Toolbar'
import { GanttChart, type GanttRow } from './GanttChart'
import {
  countTasks,
  findDependencyConflicts,
  groupTasks,
  matchesFilter,
  taskDates,
  type TaskDates,
  type TaskFilter,
} from './schedule'
import { TaskPanel } from './TaskPanel'
import { TaskSheet } from './TaskSheet'
import { shortDate, timelineRange, zoomOptions, type TimelineZoom } from './timeline'
import type { ScheduleTask, TaskDraft } from './types'

export interface ScheduleView {
  keyword: string
  /** 담당자 이름. 빈 값이면 전체 */
  assignee: string
  filter: TaskFilter
  zoom: TimelineZoom
}

export const defaultScheduleView: ScheduleView = { keyword: '', assignee: '', filter: 'all', zoom: 'week' }

export interface SchedulePageProps {
  tasks: ScheduleTask[]
  /** 상세 패널에 열린 작업. 주소(URL)와 연결하려면 바깥에서 관리한다. */
  selectedTaskId: string | null
  onSelectTask: (id: string | null) => void
  /** 새 작업 저장. 만든 작업의 id를 돌려주면 그 작업을 연다. */
  onCreateTask: (draft: TaskDraft) => string | void | Promise<string | void>
  /** 작업 수정 (끌어서 날짜 바꾸기 포함). 예외 메시지는 오류로 보여주고 막대를 원래 자리로 돌린다. */
  onUpdateTask: (id: string, changes: Partial<TaskDraft>) => void | Promise<void>
  onDeleteTask?: (id: string) => void | Promise<void>
  /** 묶음 순서와 선택지. 없으면 작업에 나온 순서 */
  groups?: string[]
  /** 담당자 선택지. 없으면 작업에 나온 이름 */
  assignees?: string[]
  /** 기준일 'YYYY-MM-DD' (오늘 선·지연 판정). 기본값: 오늘 */
  today?: string
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  initialView?: Partial<ScheduleView>
  onViewChange?: (view: ScheduleView) => void
  title?: string
}

// 이 폭 이하에서는 상세를 타임라인 옆 패널 대신 시트로 연다.
const SHEET_QUERY = '(max-width: 1100px)'
function subscribeSheet(onChange: () => void) {
  const list = window.matchMedia(SHEET_QUERY)
  list.addEventListener('change', onChange)
  return () => list.removeEventListener('change', onChange)
}
const isSheet = () => window.matchMedia(SHEET_QUERY).matches
// 서버 렌더링에서는 넓은 화면으로 그린다.
const isSheetOnServer = () => false

const filterLabels: Record<TaskFilter, string> = { all: '전체', todo: '할 일', in_progress: '진행 중', done: '완료', overdue: '지연' }

/** 프로젝트·공정 일정: 묶음별 작업 목록과 타임라인(간트 차트), 끌어서 일정 바꾸기, 선행 작업 화살표, 상세 편집. */
export function SchedulePage({
  tasks,
  selectedTaskId,
  onSelectTask,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  groups: groupsProp,
  assignees: assigneesProp,
  today: todayProp,
  loading,
  error,
  onRetry,
  initialView,
  onViewChange,
  title = '프로젝트 일정',
}: SchedulePageProps) {
  const [view, setView] = useState<ScheduleView>(() => ({ ...defaultScheduleView, ...initialView }))
  const [fallbackToday] = useState(() => toDateKey(new Date()))
  const today = todayProp ?? fallbackToday
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const [listCollapsed, setListCollapsed] = useState(false)
  const [creating, setCreating] = useState<{ group?: string } | null>(null)
  const [pending, setPending] = useState<Record<string, TaskDates>>({})
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null)
  const [todayRequest, setTodayRequest] = useState(0)
  const sheet = useSyncExternalStore(subscribeSheet, isSheet, isSheetOnServer)

  const groups = useMemo(() => [...new Set([...(groupsProp ?? []), ...tasks.map((t) => t.group)])], [groupsProp, tasks])
  const assignees = useMemo(
    () => assigneesProp ?? [...new Set(tasks.flatMap((t) => (t.assignee ? [t.assignee] : [])))].sort((a, b) => a.localeCompare(b, 'ko')),
    [assigneesProp, tasks],
  )
  const counts = countTasks(tasks, today)
  const conflicts = findDependencyConflicts(tasks)
  const conflictKeys = new Set(conflicts.map((c) => `${c.taskId}<${c.dependsOnId}`))
  const range = timelineRange(tasks, today, view.zoom)
  const keyword = view.keyword.trim().toLowerCase()
  const visible = (t: ScheduleTask) =>
    matchesFilter(t, view.filter, today) &&
    (!view.assignee || t.assignee === view.assignee) &&
    (!keyword || t.title.toLowerCase().includes(keyword) || t.id.toLowerCase().includes(keyword))
  const filtered = keyword || view.assignee || view.filter !== 'all'

  const rows: GanttRow[] = groupTasks(tasks, groups).flatMap((group) => {
    const shown = group.tasks.filter(visible)
    // 걸러 보는 중에는 맞는 작업이 없는 묶음을 숨긴다.
    if (filtered && shown.length === 0) return []
    const isCollapsed = collapsed.has(group.name)
    return [{ kind: 'group' as const, group, collapsed: isCollapsed }, ...(isCollapsed ? [] : shown.map((task) => ({ kind: 'task' as const, task })))]
  })

  function updateView(patch: Partial<ScheduleView>) {
    const next = { ...view, ...patch }
    setView(next)
    onViewChange?.(next)
  }

  async function changeDates(id: string, dates: TaskDates) {
    setPending((p) => ({ ...p, [id]: dates }))
    setMessage(null)
    try {
      await onUpdateTask(id, dates)
    } catch (e) {
      const task = tasks.find((t) => t.id === id)
      setMessage({ tone: 'danger', text: `‘${task?.title ?? id}’ 일정을 바꾸지 못했습니다. ${e instanceof Error ? e.message : ''}`.trim() })
    } finally {
      // 같은 작업을 이어서 옮겼다면(키보드 연속 입력) 마지막 값이 남도록 내가 넣은 값일 때만 지운다.
      setPending((p) => {
        if (p[id] !== dates) return p
        const rest = { ...p }
        delete rest[id]
        return rest
      })
    }
  }

  const selected = selectedTaskId ? tasks.find((t) => t.id === selectedTaskId) : undefined
  const panelOpen = Boolean(creating || selected)
  const closePanel = () => {
    setCreating(null)
    if (selectedTaskId) onSelectTask(null)
  }

  let panel: ReactNode = null
  if (creating) {
    panel = (
      <TaskPanel
        key="new"
        initialGroup={creating.group}
        tasks={tasks}
        groups={groups}
        assignees={assignees}
        today={today}
        onClose={closePanel}
        onSave={async (draft) => {
          const id = await onCreateTask(draft)
          setCreating(null)
          setMessage({ tone: 'success', text: `‘${draft.title}’ 작업을 추가했습니다.` })
          if (typeof id === 'string') onSelectTask(id)
        }}
      />
    )
  } else if (selected) {
    panel = (
      <TaskPanel
        key={selected.id}
        task={selected}
        tasks={tasks}
        groups={groups}
        assignees={assignees}
        today={today}
        onClose={closePanel}
        onSave={async (draft) => {
          await onUpdateTask(selected.id, draft)
          setMessage({ tone: 'success', text: `‘${draft.title}’ 작업을 저장했습니다.` })
        }}
        onDelete={
          onDeleteTask &&
          (async () => {
            await onDeleteTask(selected.id)
            onSelectTask(null)
            setMessage({ tone: 'success', text: `‘${selected.title}’ 작업을 삭제했습니다.` })
          })
        }
      />
    )
  }

  const header = (
    <PageHeader
      title={title}
      description="막대를 끌어 일정을 옮기고, 양 끝을 끌어 기간을 바꿉니다. 화살표는 먼저 끝나야 하는 작업(선행 작업)을 잇습니다."
      actions={
        !loading &&
        !error && (
          <Button variant="primary" icon="plus" onClick={() => setCreating({})}>
            작업 추가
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

  const byId = new Map(tasks.map((t) => [t.id, t]))
  const undatedCount = tasks.filter((t) => !taskDates(t)).length

  return (
    <div className="erp-page gnt-page">
      {header}

      {message && (
        <Notice key={message.text} tone={message.tone} live onDismiss={() => setMessage(null)}>
          {message.text}
        </Notice>
      )}
      {conflicts.length > 0 && (
        <Notice tone="warning" title={`선행 작업이 끝나기 전에 시작하는 작업이 ${conflicts.length}개 있습니다`}>
          <ul className="gnt-conflicts">
            {conflicts.map((c) => (
              <li key={`${c.taskId}<${c.dependsOnId}`}>
                <button type="button" className="erp-link" onClick={() => onSelectTask(c.taskId)}>
                  {byId.get(c.taskId)?.title ?? c.taskId}
                </button>{' '}
                ({shortDate(c.start)} 시작) ← ‘{byId.get(c.dependsOnId)?.title ?? c.dependsOnId}’ {shortDate(c.predecessorEnd)} 종료
              </li>
            ))}
          </ul>
        </Notice>
      )}

      <div className="gnt-toolbar" role="search" aria-label="작업 검색">
        <SearchInput label="작업 이름·번호 검색" value={view.keyword} onChange={(keyword) => updateView({ keyword })} placeholder="작업 이름·번호 검색" />
        <label className="gnt-toolbar__select">
          <span className="erp-visually-hidden">담당자</span>
          <select className="erp-select" value={view.assignee} onChange={(e) => updateView({ assignee: e.target.value })}>
            <option value="">담당자 전체</option>
            {assignees.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <SegmentedFilter
          label="상태"
          value={view.filter}
          onChange={(filter) => updateView({ filter })}
          options={(['all', 'todo', 'in_progress', 'done', 'overdue'] as const).map((f) => ({ value: f, label: filterLabels[f], count: counts[f] }))}
        />
      </div>

      <div className="gnt-viewbar">
        <SegmentedFilter
          label="보기 단위"
          value={view.zoom}
          onChange={(zoom) => updateView({ zoom })}
          options={zoomOptions.map((z) => ({ value: z.value, label: z.label }))}
        />
        <Button size="sm" icon="calendar" onClick={() => setTodayRequest((n) => n + 1)}>
          오늘
        </Button>
        <Button size="sm" variant="ghost" icon="list" aria-pressed={listCollapsed} onClick={() => setListCollapsed((v) => !v)}>
          목록 접기
        </Button>
        <ul className="gnt-legend" aria-label="막대 표시">
          <li>
            <span className="gnt-legend__bar gnt-legend__bar--todo" aria-hidden="true" />할 일
          </li>
          <li>
            <span className="gnt-legend__bar gnt-legend__bar--in_progress" aria-hidden="true" />
            진행 중
          </li>
          <li>
            <span className="gnt-legend__bar gnt-legend__bar--done" aria-hidden="true" />
            완료
          </li>
          <li>
            <Icon name="diamond" size={12} />
            마일스톤
          </li>
          <li>
            <span className="gnt-legend__alert" aria-hidden="true">
              <Icon name="alert" size={12} />
            </span>
            지연
          </li>
          <li>
            <span className="gnt-legend__today" aria-hidden="true" />
            오늘
          </li>
        </ul>
        {undatedCount > 0 && <p className="gnt-viewbar__note">날짜 미정 {undatedCount}개 — 그 줄의 타임라인을 누르면 일정을 정합니다.</p>}
      </div>

      {tasks.length === 0 ? (
        <div className="erp-panel">
          <StateView
            kind="empty"
            title="아직 작업이 없습니다"
            description="작업을 추가하면 타임라인에 막대로 나타납니다."
            action={
              <Button variant="primary" icon="plus" onClick={() => setCreating({})}>
                작업 추가
              </Button>
            }
          />
        </div>
      ) : rows.length === 0 ? (
        <div className="erp-panel">
          <StateView
            kind="no-results"
            onResetFilters={() => updateView({ keyword: '', assignee: '', filter: 'all' })}
            description={uiText.noResultsDescription}
          />
        </div>
      ) : (
        <div className={panelOpen && !sheet ? 'gnt-layout gnt-layout--panel' : 'gnt-layout'}>
          <GanttChart
            rows={rows}
            range={range}
            zoom={view.zoom}
            today={today}
            selectedId={selected?.id ?? null}
            listCollapsed={listCollapsed}
            pending={pending}
            conflicts={conflictKeys}
            todayRequest={todayRequest}
            onToggleGroup={(name) =>
              setCollapsed((prev) => {
                const next = new Set(prev)
                if (next.has(name)) next.delete(name)
                else next.add(name)
                return next
              })
            }
            onAddToGroup={(group) => setCreating({ group })}
            onOpenTask={(id) => {
              setCreating(null)
              onSelectTask(id)
            }}
            onChangeDates={changeDates}
          />
          {panel && !sheet && <aside className="gnt-layout__panel">{panel}</aside>}
        </div>
      )}
      {panel && (sheet || tasks.length === 0 || rows.length === 0) && <TaskSheet onClose={closePanel}>{panel}</TaskSheet>}
    </div>
  )
}
