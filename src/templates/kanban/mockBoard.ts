/**
 * 데모용 칸반 보드 목업. 실제 데이터로 바꿀 때는 이 파일을 쓰지 않으면 된다.
 * 오늘을 기준으로 기한을 정하므로 언제 열어도 기한 지남·오늘까지·임박한 카드가 섞여 보인다.
 * 이름은 모두 지어낸 값이다.
 */
import { addDaysToKey, toDateKey } from '../../ui-kit/locale'
import type { CardPriority, KanbanCard } from './types'

/** 꼬리표 순서 (색 순서와 같다) */
export const mockBoardLabels = ['구매', '재고', '정산', '시스템', '고객']
/** 담당자·검수자 선택지 */
export const mockBoardAssignees = ['김서연', '박민준', '최지우', '정하은', '강도윤', '윤예준']

// [번호, 열, 제목, 담당, 검수, 우선순위, 꼬리표, 시작일, 기한, 설명] (날짜는 오늘 기준 일, null = 없음)
type Row = [string, string, string, string | null, string | null, CardPriority, string[], number | null, number | null, string?]
const rows: Row[] = [
  ['OPS-118', 'todo', '거래처 단가표 2027년 판으로 갱신', '박민준', '최지우', 'high', ['구매'], 2, 6, '주요 거래처 12곳의 새 단가표를 받아 품목 단가를 바꾼다.'],
  ['OPS-121', 'todo', '반품 입고 검수 기준 정리', '정하은', null, 'medium', ['재고', '고객'], null, 10],
  ['OPS-123', 'todo', '연말 재고 실사 일정 공지', '강도윤', '김서연', 'urgent', ['재고'], 0, 1, '창고별 실사 시간과 출고 중단 시간을 함께 알린다.'],
  ['OPS-124', 'todo', '법인카드 사용 내역 대사', null, '최지우', 'medium', ['정산'], null, 8],
  ['OPS-126', 'todo', '거래명세서 양식에 사업자번호 추가', '윤예준', null, 'low', ['시스템'], null, null],
  ['OPS-127', 'todo', 'B2B 고객 결제 조건 재검토', '김서연', '박민준', 'medium', ['고객', '정산'], 7, 14],
  ['OPS-129', 'todo', '포장재 안전재고 수량 조정', null, null, 'low', ['재고', '구매'], null, null],
  ['OPS-112', 'in_progress', '12월 매입 세금계산서 수취 확인', '최지우', '김서연', 'high', ['정산'], -3, 0, '미수취 거래처에 재발행을 요청한다.'],
  ['OPS-114', 'in_progress', '창고 위치 코드 체계 개편', '강도윤', '윤예준', 'medium', ['재고', '시스템'], -5, 9],
  ['OPS-116', 'in_progress', '긴급 발주 승인 절차 간소화', '박민준', '김서연', 'urgent', ['구매'], -8, -2, '50만 원 이하 긴급 발주는 팀장 승인만으로 처리하는 안.'],
  ['OPS-119', 'in_progress', '고객 문의 응답 템플릿 정비', '정하은', null, 'medium', ['고객'], -1, 4],
  ['OPS-108', 'review', '11월 판매 수수료 정산', '최지우', '박민준', 'high', ['정산'], -7, 2],
  ['OPS-110', 'review', '바코드 라벨 출력 오류 수정', '윤예준', '강도윤', 'high', ['시스템', '재고'], -4, 3],
  ['OPS-111', 'review', '신규 공급처 등록 서류 검토', '김서연', '정하은', 'medium', ['구매'], -6, 5],
  ['OPS-101', 'done', '11월 재고 실사 차이 정리', '강도윤', '최지우', 'medium', ['재고'], -14, -6],
  ['OPS-102', 'done', '사무용품 정기 발주 업체 변경', '박민준', '김서연', 'low', ['구매'], -15, -9],
  ['OPS-104', 'done', '미수금 거래처 독촉 메일 발송', '김서연', '최지우', 'high', ['정산', '고객'], -8, -4],
  ['OPS-105', 'done', '출고 지시서 인쇄 양식 수정', '윤예준', '강도윤', 'low', ['시스템'], -18, -12],
  ['OPS-107', 'done', '교환 요청 처리 기준 공유', '정하은', '박민준', 'medium', ['고객'], -6, -3],
]

export function createMockBoard(now: Date = new Date()): KanbanCard[] {
  const today = toDateKey(now)
  const at = now.toISOString()
  const orders = new Map<string, number>()
  return rows.map(([id, status, title, assignee, reviewer, priority, labels, start, due, description]) => {
    const order = orders.get(status) ?? 0
    orders.set(status, order + 1)
    return {
      id,
      title,
      status,
      order,
      ...(assignee ? { assignee } : {}),
      ...(reviewer ? { reviewer } : {}),
      priority,
      labels,
      ...(start === null ? {} : { start: addDaysToKey(today, start) }),
      due: due === null ? null : addDaysToKey(today, due),
      ...(description ? { description } : {}),
      createdAt: at,
      updatedAt: at,
    }
  })
}
