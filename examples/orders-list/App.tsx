// 주문 목록만 내 React 앱에서 쓰는 최소 예제.
// 파일 위치: 내 프로젝트의 src/App.tsx, 가져온 코드는 src/erp/ 아래에 둔다.
import './erp/ui-kit/ui-kit.css'
import { OrderListPage } from './erp/templates/orders/OrderListPage'
import type { Order, OrderStatus } from './erp/templates/orders/types'

// 1) 내 시스템의 주문 데이터 (예: API 응답). 필드 이름과 상태 코드는 시스템마다 다르다.
interface MyOrderRow {
  orderNo: string
  createdAt: string
  buyer: string
  salesChannel: string
  productName: string
  qty: number
  price: number
  state: 'WAIT' | 'PAID' | 'SHIP' | 'DONE' | 'CANCEL'
}

const myRows: MyOrderRow[] = [
  { orderNo: 'A-1003', createdAt: '2026-12-14T10:20:00+09:00', buyer: '김하나', salesChannel: '자사몰', productName: '무선 마우스', qty: 2, price: 19800, state: 'PAID' },
  { orderNo: 'A-1002', createdAt: '2026-12-13T15:05:00+09:00', buyer: '이두리', salesChannel: '오픈마켓', productName: 'USB 키보드', qty: 1, price: 24500, state: 'SHIP' },
  { orderNo: 'A-1001', createdAt: '2026-12-12T09:40:00+09:00', buyer: '박세나', salesChannel: '자사몰', productName: 'A4 복사용지', qty: 3, price: 24900, state: 'DONE' },
]

// 2) 내 데이터를 템플릿의 Order 모양으로 바꾼다.
const statusMap: Record<MyOrderRow['state'], OrderStatus> = {
  WAIT: 'pending',
  PAID: 'paid',
  SHIP: 'shipped',
  DONE: 'delivered',
  CANCEL: 'cancelled',
}

function toOrder(row: MyOrderRow): Order {
  return {
    id: row.orderNo,
    orderedAt: row.createdAt,
    customerName: row.buyer,
    channel: row.salesChannel,
    items: [{ name: row.productName, quantity: row.qty, unitPrice: row.price }],
    totalAmount: row.qty * row.price,
    status: statusMap[row.state],
  }
}

// 3) 변환한 데이터를 넘긴다. 검색·상태 필터·기간·정렬·페이지는 화면이 처리한다.
export default function App() {
  return (
    <OrderListPage
      orders={myRows.map(toOrder)}
      onOpenOrder={(orderId) => {
        // 내 앱의 라우터로 상세 화면을 연다. 예: navigate(`/orders/${orderId}`)
        console.log('주문 열기', orderId)
      }}
    />
  )
}
