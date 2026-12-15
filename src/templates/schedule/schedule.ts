/**
 * 일정(간트 차트)의 업무 규칙. 화면과 분리된 순수 함수라 서버에서도 같은 규칙으로 검사할 수 있다.
 * - 날짜는 'YYYY-MM-DD' 문자열이고, 종료일은 그날을 포함한다 (12.1 ~ 12.3 = 3일).
 * - 선행 작업은 ‘끝나야 시작’ 관계다: 작업은 선행 작업의 종료일 다음 날부터 시작해야 한다.
 */
import { addDaysToKey } from '../../ui-kit/locale'
import type { StatusTone } from '../../ui-kit/StatusBadge'
import type { ScheduleTask, TaskDraft, TaskStatus } from './types'

export const taskStatuses: TaskStatus[] = ['todo', 'in_progress', 'done']

export const taskStatusMeta: Record<TaskStatus, { label: string; tone: StatusTone }> = {
  todo: { label: '할 일', tone: 'neutral' },
  in_progress: { label: '진행 중', tone: 'progress' },
  done: { label: '완료', tone: 'success' },
}

export class ScheduleError extends Error {
  name = 'ScheduleError'
}

export const TITLE_MAX = 80

/** 'YYYY-MM-DD' 모양이고 실제로 있는 날짜인지 (2월 30일 같은 날짜는 거른다) */
function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const time = Date.parse(value)
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value
}

/** to - from (일). 같은 날이면 0 */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
}

export interface TaskDates {
  start: string
  end: string
}

/** 시작일·종료일이 모두 있으면 그 날짜, 아니면 null */
export function taskDates(task: Pick<ScheduleTask, 'start' | 'end'>): TaskDates | null {
  return task.start && task.end ? { start: task.start, end: task.end } : null
}

/** 기간 일 수 (시작일·종료일 포함) */
export function durationDays(dates: TaskDates): number {
  return daysBetween(dates.start, dates.end) + 1
}

/** 기간 전체를 days일 옮긴다. */
export function shiftDates(dates: TaskDates, days: number): TaskDates {
  return { start: addDaysToKey(dates.start, days), end: addDaysToKey(dates.end, days) }
}

/**
 * 시작일이나 종료일 한쪽만 days일 옮긴다. 기간은 최소 1일이다.
 * 마일스톤은 하루짜리이므로 기간 대신 위치를 옮긴다.
 */
export function resizeDates(dates: TaskDates, edge: 'start' | 'end', days: number, milestone = false): TaskDates {
  if (milestone) return shiftDates(dates, days)
  if (edge === 'start') {
    const start = addDaysToKey(dates.start, days)
    return { start: start > dates.end ? dates.end : start, end: dates.end }
  }
  const end = addDaysToKey(dates.end, days)
  return { start: dates.start, end: end < dates.start ? dates.start : end }
}

/** 종료일이 지났는데 완료되지 않은 작업 */
export function isOverdue(task: Pick<ScheduleTask, 'status' | 'end'>, today: string): boolean {
  return task.status !== 'done' && task.end !== null && task.end < today
}

export interface DependencyConflict {
  taskId: string
  dependsOnId: string
  /** 선행 작업의 종료일 */
  predecessorEnd: string
  /** 이 작업의 시작일 */
  start: string
}

/** 선행 작업이 끝나기 전에(같은 날 포함) 시작하는 작업들. 날짜가 없는 작업은 검사하지 않는다. */
export function findDependencyConflicts(tasks: ScheduleTask[]): DependencyConflict[] {
  const byId = new Map(tasks.map((t) => [t.id, t]))
  const conflicts: DependencyConflict[] = []
  for (const task of tasks) {
    if (!task.start) continue
    for (const id of task.dependsOn) {
      const end = byId.get(id)?.end
      if (end && task.start <= end) conflicts.push({ taskId: task.id, dependsOnId: id, predecessorEnd: end, start: task.start })
    }
  }
  return conflicts
}

/** taskId의 선행 작업을 dependsOn으로 바꾸면 순환(A → B → A)이 생기는지 */
export function wouldCreateCycle(tasks: ScheduleTask[], taskId: string, dependsOn: string[]): boolean {
  const deps = new Map(tasks.map((t) => [t.id, t.dependsOn]))
  deps.set(taskId, dependsOn)
  const seen = new Set<string>()
  const stack = [...dependsOn]
  while (stack.length > 0) {
    const id = stack.pop() as string
    if (id === taskId) return true
    if (seen.has(id)) continue
    seen.add(id)
    stack.push(...(deps.get(id) ?? []))
  }
  return false
}

export interface TaskDraftErrors {
  title?: string
  group?: string
  dates?: string
  dependsOn?: string
}

/** 입력값 검증. id는 고치는 작업의 번호 (새 작업이면 없음). */
export function validateTaskDraft(draft: TaskDraft, context: { tasks: ScheduleTask[]; id?: string }): TaskDraftErrors {
  const errors: TaskDraftErrors = {}
  const title = draft.title.trim()
  if (!title) errors.title = '작업 이름을 입력하세요.'
  else if (title.length > TITLE_MAX) errors.title = `작업 이름은 ${TITLE_MAX}자 이하로 입력하세요.`
  if (!draft.group.trim()) errors.group = '묶음을 고르세요.'

  const { start } = draft
  const end = draft.milestone ? draft.start : draft.end
  if ((start === null) !== (end === null)) errors.dates = draft.milestone ? '날짜를 입력하세요.' : '시작일과 종료일을 함께 입력하세요.'
  else if ((start && !isDateKey(start)) || (end && !isDateKey(end))) errors.dates = '날짜 형식이 올바르지 않습니다.'
  else if (start && end && end < start) errors.dates = '종료일은 시작일과 같거나 뒤여야 합니다.'

  const known = new Set(context.tasks.map((t) => t.id))
  if (context.id && draft.dependsOn.includes(context.id)) errors.dependsOn = '자기 자신을 선행 작업으로 고를 수 없습니다.'
  else if (draft.dependsOn.some((id) => !known.has(id))) errors.dependsOn = '없는 작업이 선행 작업에 들어 있습니다.'
  else if (context.id && wouldCreateCycle(context.tasks, context.id, draft.dependsOn))
    errors.dependsOn = '선행 작업이 돌고 돌아 이 작업으로 이어집니다. 선행 작업을 다시 고르세요.'
  return errors
}

export function hasDraftErrors(errors: TaskDraftErrors): boolean {
  return Object.keys(errors).length > 0
}

/** 저장할 모양으로 정리한다: 앞뒤 공백 제거, 마일스톤은 종료일 = 시작일, 선행 작업 중복 제거. */
export function normalizeDraft(draft: TaskDraft): TaskDraft {
  const assignee = draft.assignee?.trim()
  return {
    title: draft.title.trim(),
    group: draft.group.trim(),
    ...(assignee ? { assignee } : {}),
    status: draft.status,
    start: draft.start,
    end: draft.milestone ? draft.start : draft.end,
    ...(draft.milestone ? { milestone: true } : {}),
    dependsOn: [...new Set(draft.dependsOn)],
  }
}

export function createTask(draft: TaskDraft, meta: { id: string; at?: string }): ScheduleTask {
  return { id: meta.id, ...normalizeDraft(draft), updatedAt: meta.at ?? new Date().toISOString() }
}

/** 바꾼 값을 합친 새 작업. 날짜만 옮길 때는 changes에 start·end만 넘긴다. */
export function updateTask(task: ScheduleTask, changes: Partial<TaskDraft>, meta: { at?: string } = {}): ScheduleTask {
  // normalizeDraft는 입력 항목만 골라 담으므로 id·updatedAt은 여기서 다시 붙인다.
  return { id: task.id, ...normalizeDraft({ ...task, ...changes }), updatedAt: meta.at ?? new Date().toISOString() }
}

/** 작업을 지우고, 다른 작업의 선행 작업 목록에서도 뺀다. */
export function removeTask(tasks: ScheduleTask[], id: string): ScheduleTask[] {
  return tasks
    .filter((t) => t.id !== id)
    .map((t) => (t.dependsOn.includes(id) ? { ...t, dependsOn: t.dependsOn.filter((d) => d !== id) } : t))
}

/** 다음 작업 번호 T-NNN. 서버가 번호를 정한다면 쓰지 않아도 된다. */
export function nextTaskId(tasks: ScheduleTask[]): string {
  const max = tasks.reduce((m, t) => Math.max(m, Number(/^T-(\d+)$/.exec(t.id)?.[1] ?? 0)), 0)
  return `T-${String(max + 1).padStart(3, '0')}`
}

export interface TaskGroup {
  name: string
  tasks: ScheduleTask[]
  /** 묶음 안 작업의 가장 이른 시작일·가장 늦은 종료일 (날짜 있는 작업이 없으면 null) */
  start: string | null
  end: string | null
  done: number
}

/** 묶음별로 모은다. order에 있는 묶음이 먼저(작업이 없어도 포함), 나머지는 처음 나온 순서. */
export function groupTasks(tasks: ScheduleTask[], order: string[] = []): TaskGroup[] {
  const names = [...new Set([...order, ...tasks.map((t) => t.group)])]
  return names.map((name) => {
    const list = tasks.filter((t) => t.group === name)
    const dated = list.flatMap((t) => {
      const d = taskDates(t)
      return d ? [d] : []
    })
    return {
      name,
      tasks: list,
      start: dated.length ? dated.reduce((m, d) => (d.start < m ? d.start : m), dated[0]!.start) : null,
      end: dated.length ? dated.reduce((m, d) => (d.end > m ? d.end : m), dated[0]!.end) : null,
      done: list.filter((t) => t.status === 'done').length,
    }
  })
}

export type TaskFilter = 'all' | TaskStatus | 'overdue'

export function countTasks(tasks: ScheduleTask[], today: string): Record<TaskFilter, number> {
  const counts: Record<TaskFilter, number> = { all: tasks.length, todo: 0, in_progress: 0, done: 0, overdue: 0 }
  for (const t of tasks) {
    counts[t.status] += 1
    if (isOverdue(t, today)) counts.overdue += 1
  }
  return counts
}

export function matchesFilter(task: ScheduleTask, filter: TaskFilter, today: string): boolean {
  if (filter === 'all') return true
  if (filter === 'overdue') return isOverdue(task, today)
  return task.status === filter
}
