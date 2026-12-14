import type { StatusTone } from '../../ui-kit/StatusBadge'
import type { Order, OrderStatus } from './types'

/** 정상 진행 순서. 취소는 이 흐름 밖의 종료 상태다. */
export const ORDER_FLOW: OrderStatus[] = ['pending', 'paid', 'preparing', 'shipped', 'delivered']
export const ORDER_STATUSES: OrderStatus[] = [...ORDER_FLOW, 'cancelled']

export const orderStatusMeta: Record<OrderStatus, { label: string; tone: StatusTone }> = {
  pending: { label: '결제 대기', tone: 'neutral' },
  paid: { label: '결제 완료', tone: 'warning' },
  preparing: { label: '상품 준비', tone: 'progress' },
  shipped: { label: '배송 중', tone: 'info' },
  delivered: { label: '배송 완료', tone: 'success' },
  cancelled: { label: '취소', tone: 'danger' },
}

/** 각 상태에서 바로 넘어갈 수 있는 상태 */
const allowedNext: Record<OrderStatus, OrderStatus[]> = {
  pending: ['paid', 'cancelled'],
  paid: ['preparing', 'cancelled'],
  preparing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
}

export type StatusChangeCheck = { allowed: true } | { allowed: false; reason: string }

/** 상태 변경이 가능한지와, 불가능하면 그 이유를 돌려준다. 화면과 저장 로직이 같은 규칙을 쓴다. */
export function checkOrderStatusChange(from: OrderStatus, to: OrderStatus): StatusChangeCheck {
  if (from === to) return { allowed: false, reason: '이미 같은 상태입니다.' }
  if (allowedNext[from].includes(to)) return { allowed: true }

  const label = (s: OrderStatus) => orderStatusMeta[s].label
  if (from === 'delivered') {
    return { allowed: false, reason: '배송 완료된 주문은 상태를 바꿀 수 없습니다. 반품·교환은 별도 절차로 처리하세요.' }
  }
  if (from === 'cancelled') {
    return { allowed: false, reason: '취소된 주문은 다시 진행할 수 없습니다. 필요하면 새 주문으로 등록하세요.' }
  }
  if (to === 'cancelled') {
    return { allowed: false, reason: '배송이 시작된 주문은 취소할 수 없습니다. 배송 완료 후 반품으로 처리하세요.' }
  }
  const fromIndex = ORDER_FLOW.indexOf(from)
  const toIndex = ORDER_FLOW.indexOf(to)
  if (toIndex < fromIndex) {
    return { allowed: false, reason: `'${label(to)}' 단계로 되돌릴 수 없습니다. 주문 상태는 앞 단계로 돌아가지 않습니다.` }
  }
  const nextStep = ORDER_FLOW[fromIndex + 1] as OrderStatus
  return { allowed: false, reason: `'${label(nextStep)}' 단계를 먼저 거쳐야 합니다.` }
}

export function nextOrderStatuses(from: OrderStatus): OrderStatus[] {
  return allowedNext[from]
}

export class OrderStatusChangeError extends Error {}

/**
 * 상태를 바꾼 새 주문 객체를 돌려준다 (원본은 바꾸지 않는다).
 * 허용되지 않는 변경이면 OrderStatusChangeError를 던진다.
 */
export function changeOrderStatus(
  order: Order,
  to: OrderStatus,
  options: { at?: string; note?: string } = {},
): Order {
  const check = checkOrderStatusChange(order.status, to)
  if (!check.allowed) throw new OrderStatusChangeError(check.reason)
  const note = options.note?.trim()
  return {
    ...order,
    status: to,
    history: [
      ...(order.history ?? []),
      { at: options.at ?? new Date().toISOString(), from: order.status, to, ...(note ? { note } : {}) },
    ],
  }
}
