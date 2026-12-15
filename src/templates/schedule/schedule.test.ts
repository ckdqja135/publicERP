import { describe, expect, it } from 'vitest'
import { createMockSchedule } from './mockSchedule'
import {
  countTasks,
  createTask,
  findDependencyConflicts,
  groupTasks,
  hasDraftErrors,
  isOverdue,
  nextTaskId,
  removeTask,
  resizeDates,
  shiftDates,
  updateTask,
  validateTaskDraft,
  wouldCreateCycle,
} from './schedule'
import { timelineRange, timelineScale, weekday } from './timeline'
import type { ScheduleTask, TaskDraft } from './types'

const task = (id: string, start: string | null, end: string | null, dependsOn: string[] = [], extra: Partial<ScheduleTask> = {}): ScheduleTask => ({
  id,
  title: `작업 ${id}`,
  group: '기획',
  status: 'todo',
  start,
  end,
  dependsOn,
  ...extra,
})

const tasks = [
  task('T-001', '2026-12-01', '2026-12-05'),
  task('T-002', '2026-12-08', '2026-12-12', ['T-001']),
  task('T-003', '2026-12-10', '2026-12-20', ['T-002']),
]

const draft: TaskDraft = { title: ' 새 작업 ', group: '기획', status: 'todo', start: '2026-12-14', end: '2026-12-18', dependsOn: [] }

describe('일정 날짜 계산', () => {
  it('막대를 끌면 기간째 옮기고, 끝을 끌면 한쪽만 바꾸되 최소 1일을 지킨다', () => {
    const dates = { start: '2026-12-28', end: '2027-01-02' }
    expect(shiftDates(dates, 3)).toEqual({ start: '2026-12-31', end: '2027-01-05' })
    expect(resizeDates(dates, 'end', -2)).toEqual({ start: '2026-12-28', end: '2026-12-31' })
    expect(resizeDates(dates, 'end', -30)).toEqual({ start: '2026-12-28', end: '2026-12-28' })
    expect(resizeDates(dates, 'start', 30)).toEqual({ start: '2027-01-02', end: '2027-01-02' })
    // 마일스톤은 늘이지 않고 옮긴다
    expect(resizeDates({ start: '2026-12-10', end: '2026-12-10' }, 'end', 2, true)).toEqual({ start: '2026-12-12', end: '2026-12-12' })
  })

  it('종료일이 지났는데 완료되지 않은 작업만 지연이다', () => {
    expect(isOverdue({ status: 'in_progress', end: '2026-12-14' }, '2026-12-15')).toBe(true)
    expect(isOverdue({ status: 'in_progress', end: '2026-12-15' }, '2026-12-15')).toBe(false)
    expect(isOverdue({ status: 'done', end: '2026-12-01' }, '2026-12-15')).toBe(false)
    expect(isOverdue({ status: 'todo', end: null }, '2026-12-15')).toBe(false)
  })

  it('선행 작업이 끝나기 전(같은 날 포함)에 시작하면 충돌이다', () => {
    expect(findDependencyConflicts(tasks)).toEqual([{ taskId: 'T-003', dependsOnId: 'T-002', predecessorEnd: '2026-12-12', start: '2026-12-10' }])
    // 날짜 미정 작업은 검사하지 않는다
    expect(findDependencyConflicts([task('A', null, null), task('B', '2026-12-01', '2026-12-02', ['A'])])).toEqual([])
  })
})

describe('작업 입력 검증', () => {
  it('정상 입력은 오류가 없다', () => {
    expect(hasDraftErrors(validateTaskDraft(draft, { tasks }))).toBe(false)
    expect(hasDraftErrors(validateTaskDraft({ ...draft, start: null, end: null }, { tasks }))).toBe(false)
  })

  it('이름·묶음·기간을 검사한다', () => {
    const errors = validateTaskDraft({ ...draft, title: '  ', group: '', start: '2026-12-18', end: '2026-12-14' }, { tasks })
    expect(errors).toEqual({ title: '작업 이름을 입력하세요.', group: '묶음을 고르세요.', dates: '종료일은 시작일과 같거나 뒤여야 합니다.' })
    expect(validateTaskDraft({ ...draft, end: null }, { tasks }).dates).toBe('시작일과 종료일을 함께 입력하세요.')
    expect(validateTaskDraft({ ...draft, start: '2026-02-30' }, { tasks }).dates).toBe('날짜 형식이 올바르지 않습니다.')
    // 마일스톤은 종료일 없이 시작일만 있으면 된다
    expect(validateTaskDraft({ ...draft, milestone: true, end: null }, { tasks }).dates).toBeUndefined()
  })

  it('자기 자신·없는 작업·순환 선행 작업을 막는다', () => {
    expect(validateTaskDraft({ ...draft, dependsOn: ['T-001'] }, { tasks, id: 'T-001' }).dependsOn).toMatch('자기 자신')
    expect(validateTaskDraft({ ...draft, dependsOn: ['T-999'] }, { tasks }).dependsOn).toMatch('없는 작업')
    // T-001 ← T-002 ← T-003 이므로 T-001이 T-003을 선행으로 삼으면 순환
    expect(wouldCreateCycle(tasks, 'T-001', ['T-003'])).toBe(true)
    expect(wouldCreateCycle(tasks, 'T-003', ['T-001'])).toBe(false)
    expect(validateTaskDraft({ ...draft, dependsOn: ['T-003'] }, { tasks, id: 'T-001' }).dependsOn).toMatch('돌고 돌아')
  })
})

describe('작업 저장', () => {
  it('새 작업은 공백을 정리하고, 마일스톤은 종료일 = 시작일로 저장한다', () => {
    const created = createTask({ ...draft, assignee: ' ', milestone: true, dependsOn: ['T-001', 'T-001'] }, { id: nextTaskId(tasks), at: 'AT' })
    expect(created).toEqual({
      id: 'T-004',
      title: '새 작업',
      group: '기획',
      status: 'todo',
      start: '2026-12-14',
      end: '2026-12-14',
      milestone: true,
      dependsOn: ['T-001'],
      updatedAt: 'AT',
    })
  })

  it('날짜만 바꾸면 나머지는 그대로 두고, 마일스톤을 끄면 표시를 뺀다', () => {
    const base = task('T-009', '2026-12-10', '2026-12-10', [], { milestone: true, assignee: '김하나' })
    const moved = updateTask(base, { start: '2026-12-12', end: '2026-12-12' }, { at: 'AT' })
    expect(moved).toMatchObject({ id: 'T-009', assignee: '김하나', milestone: true, start: '2026-12-12', end: '2026-12-12', updatedAt: 'AT' })
    const plain = updateTask(base, { milestone: false, end: '2026-12-15', assignee: undefined })
    expect(plain.milestone).toBeUndefined()
    expect(plain.assignee).toBeUndefined()
    expect(plain.end).toBe('2026-12-15')
  })

  it('작업을 지우면 다른 작업의 선행 작업에서도 빠진다', () => {
    const left = removeTask(tasks, 'T-002')
    expect(left.map((t) => t.id)).toEqual(['T-001', 'T-003'])
    expect(left.find((t) => t.id === 'T-003')?.dependsOn).toEqual([])
  })

  it('묶음은 정한 순서가 먼저이고, 기간·완료 수를 함께 센다', () => {
    const groups = groupTasks([...tasks, task('X', '2026-11-20', '2026-11-22', [], { group: '개발', status: 'done' })], ['개발', '기획', '오픈'])
    expect(groups.map((g) => [g.name, g.tasks.length, g.start, g.end, g.done])).toEqual([
      ['개발', 1, '2026-11-20', '2026-11-22', 1],
      ['기획', 3, '2026-12-01', '2026-12-20', 0],
      ['오픈', 0, null, null, 0],
    ])
  })
})

describe('타임라인 범위와 눈금', () => {
  it('일·주 보기는 월요일에서 시작해 일요일에 끝나고, 월 보기는 1일에서 시작한다', () => {
    for (const zoom of ['day', 'week'] as const) {
      const range = timelineRange(tasks, '2026-12-15', zoom)
      expect(weekday(range.start)).toBe(0)
      expect(range.days % 7).toBe(0)
      expect(range.start <= '2026-12-01').toBe(true)
    }
    const month = timelineRange(tasks, '2026-12-15', 'month')
    expect(month.start.endsWith('-01')).toBe(true)
    expect(month.days).toBeGreaterThanOrEqual(400)
  })

  it('눈금 칸은 범위를 빈틈없이 채우고 오늘 칸을 표시한다', () => {
    for (const zoom of ['day', 'week', 'month'] as const) {
      const range = timelineRange(tasks, '2026-12-15', zoom)
      const scale = timelineScale(range, zoom, '2026-12-15')
      for (const row of [scale.top, scale.bottom]) {
        expect(row.reduce((sum, c) => sum + c.span, 0)).toBe(range.days)
        expect(row.filter((c) => c.today)).toHaveLength(1)
      }
    }
  })
})

describe('일정 목업', () => {
  it('지연 1개, 선행 작업 충돌 1개, 날짜 미정 2개를 담고 입력 규칙을 지킨다', () => {
    const mock = createMockSchedule(new Date('2026-12-15T03:00:00.000Z'))
    expect(countTasks(mock, '2026-12-15').overdue).toBe(1)
    expect(findDependencyConflicts(mock)).toHaveLength(1)
    expect(mock.filter((t) => t.start === null)).toHaveLength(2)
    for (const t of mock) expect(validateTaskDraft(t, { tasks: mock, id: t.id }), t.id).toEqual({})
  })
})
