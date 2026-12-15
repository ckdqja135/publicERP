/**
 * 데모용 일정 목업. 실제 데이터로 바꿀 때는 이 파일을 쓰지 않으면 된다.
 * 오늘을 기준으로 날짜를 정하므로 언제 열어도 지난 일·진행 중·앞으로 할 일이 섞여 보인다.
 * 일부러 지연된 작업 1개, 선행 작업보다 먼저 시작하는 작업 1개, 날짜를 정하지 않은 작업 2개를 넣었다.
 * 이름은 모두 지어낸 값이다.
 */
import { addDaysToKey, toDateKey } from '../../ui-kit/locale'
import type { ScheduleTask, TaskStatus } from './types'

/** 묶음 순서 */
export const mockScheduleGroups = ['기획', '공간·설비', '시스템', '운영 준비', '오픈']
/** 담당자 선택지 */
export const mockAssignees = ['김서연', '박민준', '최지우', '정하은', '강도윤', '윤예준', '서수아', '임지호']

// [번호, 묶음, 작업, 담당, 상태, 시작(오늘 기준 일), 끝(오늘 기준 일), 선행 작업, 마일스톤]
type Row = [string, string, string, string, TaskStatus, number | null, number | null, string[], boolean?]
const rows: Row[] = [
  ['T-101', '기획', '이전 요구사항 정리', '김서연', 'done', -34, -26, []],
  ['T-102', '기획', '이전 일정·예산 승인', '박민준', 'done', -25, -21, ['T-101']],
  ['T-103', '기획', '프로젝트 킥오프', '김서연', 'done', -20, -20, ['T-102'], true],
  ['T-201', '공간·설비', '신규 센터 도면 확정', '최지우', 'done', -19, -11, ['T-103']],
  ['T-202', '공간·설비', '랙·선반 발주', '정하은', 'in_progress', -9, 3, ['T-201']],
  ['T-203', '공간·설비', '랙 설치', '강도윤', 'todo', 4, 12, ['T-202']],
  ['T-204', '공간·설비', '네트워크·전기 공사', '윤예준', 'in_progress', -6, 8, ['T-201']],
  ['T-205', '공간·설비', '지게차·장비 반입', '강도윤', 'todo', 11, 14, ['T-203']],
  ['T-301', '시스템', '창고 위치 코드 설계', '서수아', 'done', -15, -8, ['T-103']],
  ['T-302', '시스템', '재고 이관 계획', '서수아', 'in_progress', -7, -2, ['T-301']],
  ['T-303', '시스템', '바코드 프린터·스캐너 설정', '윤예준', 'todo', 9, 14, ['T-204']],
  ['T-304', '시스템', '시스템 이관 리허설', '서수아', 'todo', 15, 18, ['T-302', 'T-303']],
  ['T-401', '운영 준비', '작업자 교육 자료 작성', '임지호', 'in_progress', -3, 6, []],
  ['T-402', '운영 준비', '작업자 교육', '임지호', 'todo', 17, 21, ['T-401', 'T-203']],
  ['T-403', '운영 준비', '운송사 계약 변경', '박민준', 'todo', null, null, []],
  ['T-404', '운영 준비', '협력사 이전 안내 공문', '정하은', 'todo', 2, 4, ['T-102']],
  ['T-501', '오픈', '재고 실사·이동', '강도윤', 'todo', 22, 27, ['T-304', 'T-205']],
  ['T-502', '오픈', '시범 운영', '임지호', 'todo', 28, 32, ['T-501', 'T-402']],
  ['T-503', '오픈', '신규 물류센터 정식 오픈', '김서연', 'todo', 35, 35, ['T-502'], true],
  ['T-504', '오픈', '오픈 후 점검 회의', '김서연', 'todo', null, null, ['T-503']],
]

export function createMockSchedule(now: Date = new Date()): ScheduleTask[] {
  const today = toDateKey(now)
  const at = now.toISOString()
  return rows.map(([id, group, title, assignee, status, start, end, dependsOn, milestone]) => ({
    id,
    title,
    group,
    assignee,
    status,
    start: start === null ? null : addDaysToKey(today, start),
    end: end === null ? null : addDaysToKey(today, end),
    ...(milestone ? { milestone: true } : {}),
    dependsOn,
    updatedAt: at,
  }))
}
