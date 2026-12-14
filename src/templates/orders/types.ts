/** 주문 상태. 이름과 변경 규칙은 status.ts에 있다. */
export type OrderStatus = 'pending' | 'paid' | 'preparing' | 'shipped' | 'delivered' | 'cancelled'

export interface OrderItem {
  sku?: string
  name: string
  quantity: number
  /** 원 단위 단가 */
  unitPrice: number
}

export interface OrderStatusChange {
  /** ISO 8601 시각 */
  at: string
  /** 최초 접수 기록이면 null */
  from: OrderStatus | null
  to: OrderStatus
  note?: string
}

/**
 * 주문 목록·상세 화면이 필요로 하는 주문 데이터.
 * 내 시스템의 주문 데이터를 이 모양으로 바꿔서 넘기면 된다.
 */
export interface Order {
  /** 주문번호 */
  id: string
  /** ISO 8601 주문 시각 (예: '2026-12-14T09:30:00+09:00') */
  orderedAt: string
  customerName: string
  /** 판매 채널 (자유 문구) */
  channel: string
  items: OrderItem[]
  /** 결제 금액 (할인·배송비 반영 후) */
  totalAmount: number
  status: OrderStatus
  shippingAddress?: string
  /** 상태 변경 이력. 상세 화면에서만 쓰며 없으면 빈 이력으로 보여준다. */
  history?: OrderStatusChange[]
}
