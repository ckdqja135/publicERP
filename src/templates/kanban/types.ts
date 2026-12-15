/** 카드 우선순위. 이름·아이콘은 board.ts의 priorityMeta에 있다. */
export type CardPriority = 'urgent' | 'high' | 'medium' | 'low'

/** 보드의 열 하나 (업무 상태). 내 시스템의 상태 목록을 이 모양으로 넘긴다. */
export interface BoardColumn {
  /** 카드의 status 값과 같다 */
  id: string
  title: string
  /** 이 열에 동시에 둘 카드 수 한도(진행 중 업무 제한). 넘으면 경고만 하고 막지는 않는다. */
  wipLimit?: number
  /** 끝난 업무를 모으는 열. 이 열의 카드는 기한 경고를 하지 않는다. */
  done?: boolean
}

/**
 * 칸반 보드의 카드 한 장.
 * 내 시스템의 업무·이슈 데이터를 이 모양으로 바꿔서 넘기면 된다.
 */
export interface KanbanCard {
  /** 카드 번호 (예: OPS-101) */
  id: string
  title: string
  /** 들어 있는 열의 id */
  status: string
  /** 열 안의 순서. 작을수록 위다. 옮기면 moveCard가 다시 매긴다. */
  order: number
  assignee?: string
  /** 검수자: 끝난 일을 확인하는 사람. 담당자와 달라야 한다. 카드 상세에서만 보인다. */
  reviewer?: string
  priority: CardPriority
  /** 분류 꼬리표 (예: 구매, 재고) */
  labels: string[]
  /** 시작일 'YYYY-MM-DD'. 정하지 않았으면 비워 둔다. 카드 상세에서만 보인다. */
  start?: string
  /** 기한 'YYYY-MM-DD'. 없으면 null */
  due: string | null
  description?: string
  /** ISO 8601 */
  createdAt?: string
  updatedAt?: string
}

/** 카드를 만들거나 고칠 때 입력하는 값 */
export type CardDraft = Omit<KanbanCard, 'id' | 'order' | 'createdAt' | 'updatedAt'>

/**
 * 카드를 놓을 자리: status 열에서 beforeId 카드 바로 앞 (null이면 열 맨 끝).
 * 담당자·우선순위별 줄로 나눠 볼 때 다른 줄에 놓으면 그 값도 patch로 함께 바뀐다.
 */
export interface CardMove {
  status: string
  beforeId: string | null
  patch?: { assignee?: string; priority?: CardPriority }
}
