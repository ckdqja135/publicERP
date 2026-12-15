/** 작업 상태. 이름과 색은 schedule.ts의 taskStatusMeta에 있다. */
export type TaskStatus = 'todo' | 'in_progress' | 'done'

/**
 * 일정(간트 차트) 화면이 필요로 하는 작업 한 건.
 * 내 시스템의 작업·공정 데이터를 이 모양으로 바꿔서 넘기면 된다.
 */
export interface ScheduleTask {
  /** 작업 번호 */
  id: string
  title: string
  /** 묶음 이름 (예: 기획, 개발). 같은 묶음끼리 모아 접고 펼친다. */
  group: string
  assignee?: string
  status: TaskStatus
  /** 시작일 'YYYY-MM-DD'. 아직 정하지 않았으면 null */
  start: string | null
  /** 종료일 'YYYY-MM-DD' (그날 포함). 시작일과 함께 정하거나 함께 비운다. */
  end: string | null
  /** 마일스톤: 하루짜리 기준점 (시작일 = 종료일) */
  milestone?: boolean
  /** 먼저 끝나야 시작할 수 있는 작업들의 id (선행 작업) */
  dependsOn: string[]
  /** ISO 8601 마지막 변경 시각 */
  updatedAt?: string
}

/** 작업을 만들거나 고칠 때 입력하는 값 */
export type TaskDraft = Omit<ScheduleTask, 'id' | 'updatedAt'>
