/**
 * 판매 실적 리포트가 받는 판매 기록 한 건 (주문 한 건).
 * 내 시스템의 주문·매출 데이터를 이 모양으로 바꿔서 넘기면 된다.
 */
export interface SalesRecord {
  id: string
  /** ISO 8601 주문 시각 (예: '2026-12-14T09:30:00+09:00') */
  orderedAt: string
  /** 판매 채널 (자유 문구) */
  channel: string
  /** 상품 분류 (자유 문구) */
  category: string
  /** 결제 금액 (원) */
  amount: number
  /** 취소된 주문이면 true. 매출·주문 수·평균 금액에서 빠지고 취소율에만 센다. */
  cancelled?: boolean
}

/**
 * 차트의 색 번호.
 * - 1~6: 계열 색 순서 (charts.css의 --chr-1 ~ --chr-6). 같은 대상에는 필터가 바뀌어도 같은 번호를 준다.
 * - 'accent': 계열이 하나뿐인 차트의 색 (기본값은 ui-kit의 주요 색)
 * - 'muted': 비교용 회색 (이전 기간 등)
 */
export type ChartColor = 1 | 2 | 3 | 4 | 5 | 6 | 'accent' | 'muted'

/** 선·막대 차트의 계열 하나. values는 x축 라벨과 같은 순서·개수다. */
export interface ChartSeries {
  /** 범례·툴팁에 쓰는 이름 */
  name: string
  values: number[]
  color: ChartColor
}
